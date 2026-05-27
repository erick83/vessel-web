<script lang="ts">
  import type { User } from '../models/user';
  import { onMount } from 'svelte';

  interface AnalyticsProps {
    currentUser?: User | null;
    activeTenantId?: string;
  }

  let { currentUser = null, activeTenantId = "" }: AnalyticsProps = $props();

  // Fallback to localStorage if currentUser is not passed
  let localUser: User | null = null;
  const authData = localStorage.getItem("vessel_auth");
  if (authData) {
    try {
      localUser = JSON.parse(authData).user;
    } catch (e) {}
  }

  const user = $derived(currentUser || localUser);
  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api/v1';

  function getHeaders(): Record<string, string> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const auth = localStorage.getItem("vessel_auth");
    if (auth) {
      try {
        const data = JSON.parse(auth);
        headers["Authorization"] = `Bearer ${data.token}`;
      } catch (e) {}
    }
    return headers;
  }

  async function apiCall(path: string, options: RequestInit = {}): Promise<any> {
    const mergedHeaders = new Headers(getHeaders());
    if (options.headers) {
      new Headers(options.headers).forEach((value, key) => {
        mergedHeaders.set(key, value);
      });
    }

    let url = `${API_BASE}${path}`;

    if (user?.role === "system_admin" && activeTenantId) {
      try {
        const urlObj = new URL(url);
        urlObj.searchParams.set("tenant_id", activeTenantId);
        url = urlObj.toString();
      } catch (e) {
        const separator = url.includes("?") ? "&" : "?";
        url = `${url}${separator}tenant_id=${activeTenantId}`;
      }
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers: mergedHeaders,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body?.error?.message || `Request failed (${response.status})`
        );
      }
      if (response.status === 204) return null;
      return await response.json();
    } catch (e) {
      console.error(`API call to ${path} failed:`, e);
      throw e;
    }
  }

  let selectedRange = $state<string>('Today');
  const apiRange = $derived(selectedRange.toLowerCase() === 'today' ? 'today' : selectedRange.toLowerCase() === '7d' ? '7d' : '30d');

  interface KPI {
    title: string;
    value: string;
    change: string;
    isUp: boolean | null;
    icon: string;
  }

  interface Leader {
    name: string;
    initial: string;
    orders: number;
    amount: string;
    progress: number;
    color: string;
  }

  interface Activity {
    time: string;
    type: string;
    text: string;
  }

  interface RRTeam {
    name: string;
    value: number;
    color: string;
  }

  interface ApiKpiCard {
    label: string;
    value: number;
    formatted: string;
    change_pct: number;
    icon: string;
  }

  interface ApiRevenueData {
    labels: string[];
    values: number[];
  }

  interface ApiLeaderboardEntry {
    agent_id: string;
    agent_name: string;
    agent_avatar?: string;
    orders_count: number;
    total_sales: number;
    avg_response_sec: number;
  }

  interface ApiLiveActivity {
    id: string;
    event_type: string;
    title: string;
    description?: string;
    agent_name?: string;
    created_at: string;
  }

  interface ApiRrTeam {
    team_name: string;
    online_agents: number;
    total_agents: number;
    active_chats: number;
    capacity_pct: number;
  }

  // Reactive states
  let kpis = $state<KPI[]>([]);
  let revenueData = $state<ApiRevenueData>({ labels: [], values: [] });
  let leaders = $state<Leader[]>([]);
  let activities = $state<Activity[]>([]);
  let rawRrTeams = $state<ApiRrTeam[]>([]);
  let isLoading = $state<boolean>(false);

  // Derived states
  let rrTeams = $derived<RRTeam[]>(
    rawRrTeams.map(t => {
      let color = 'var(--secondary)';
      if (t.capacity_pct >= 80) color = 'var(--action-green)';
      else if (t.capacity_pct < 30) color = 'var(--status-warning)';
      return {
        name: t.team_name,
        value: t.capacity_pct,
        color
      };
    })
  );

  let avgCapacity = $derived.by(() => {
    if (rawRrTeams.length === 0) return '0%';
    const sum = rawRrTeams.reduce((acc, t) => acc + t.capacity_pct, 0);
    return `${Math.round(sum / rawRrTeams.length)}%`;
  });

  let totalOnlineAgents = $derived.by(() => {
    if (rawRrTeams.length === 0) return '0 / 0';
    const online = rawRrTeams.reduce((acc, t) => acc + t.online_agents, 0);
    const total = rawRrTeams.reduce((acc, t) => acc + t.total_agents, 0);
    return `${online} / ${total}`;
  });

  let totalActiveChats = $derived(rawRrTeams.reduce((acc, t) => acc + t.active_chats, 0));

  // SVG Line Chart derived paths
  let linePath = $derived.by(() => {
    if (!revenueData.values || revenueData.values.length === 0) return '';
    const maxVal = Math.max(...revenueData.values, 1);
    const points = revenueData.values.map((v, i) => {
      const x = (i / Math.max(revenueData.values.length - 1, 1)) * 100;
      const y = 90 - (v / maxVal) * 70;
      return `${x},${y}`;
    });
    return 'M ' + points.join(' L ');
  });

  let areaPath = $derived(linePath ? `${linePath} L 100,100 L 0,100 Z` : '');

  let displayLabels = $derived.by(() => {
    const lbls = revenueData.labels || [];
    if (lbls.length <= 6) return lbls;
    const result: string[] = [];
    const step = (lbls.length - 1) / 5;
    for (let i = 0; i < 6; i++) {
      result.push(lbls[Math.round(i * step)]);
    }
    return result;
  });

  // Fetch functions
  async function fetchKPIs() {
    try {
      const res = await apiCall(`/analytics/kpis?range=${apiRange}`);
      if (Array.isArray(res)) {
        kpis = res.map((card: ApiKpiCard) => {
          let title = card.label;
          let value = card.formatted;
          let change = card.change_pct !== 0 ? `${card.change_pct > 0 ? '+' : ''}${card.change_pct}%` : '0%';
          let isUp: boolean | null = card.change_pct > 0 ? true : (card.change_pct < 0 ? false : null);

          let icon = 'analytics';
          if (card.icon === 'shopping-cart') icon = 'shopping_cart';
          else if (card.icon === 'dollar-sign') icon = 'payments';
          else if (card.icon === 'message-circle') icon = 'chat';
          else if (card.icon === 'clock') icon = 'timer';

          return { title, value, change, isUp, icon };
        });
      }
    } catch (e) {
      console.error('Failed to fetch KPIs:', e);
    }
  }

  async function fetchRevenue() {
    try {
      const rangeParam = apiRange === 'today' ? '7d' : apiRange;
      const res = await apiCall(`/analytics/revenue?range=${rangeParam}&granularity=day`);
      if (res && Array.isArray(res.labels) && Array.isArray(res.values)) {
        revenueData = res;
      }
    } catch (e) {
      console.error('Failed to fetch Revenue data:', e);
    }
  }

  async function fetchLeaderboard() {
    try {
      const res = await apiCall(`/agents/leaderboard?range=${apiRange}`);
      if (Array.isArray(res)) {
        const maxSales = Math.max(...res.map((l: ApiLeaderboardEntry) => l.total_sales), 1);
        leaders = res.map((l: ApiLeaderboardEntry, i: number) => {
          const name = l.agent_name || 'Agent';
          const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
          return {
            name,
            initial: initials,
            orders: l.orders_count,
            amount: `$${l.total_sales.toFixed(0)}`,
            progress: Math.round((l.total_sales / maxSales) * 100),
            color: i === 0 ? 'var(--action-green)' : 'var(--secondary)'
          };
        });
      }
    } catch (e) {
      console.error('Failed to fetch Leaderboard:', e);
    }
  }

  async function fetchActivity() {
    try {
      const res = await apiCall('/analytics/activity?limit=20');
      if (Array.isArray(res)) {
        activities = res.map((act: ApiLiveActivity) => {
          let type = 'info';
          const ev = act.event_type || '';
          if (ev === 'payment_received' || ev === 'confirmed' || ev === 'paid') {
            type = 'success';
          } else if (ev === 'created' || ev === 'processing') {
            type = 'pending';
          } else if (ev === 'cancelled' || ev === 'payment_failed' || ev === 'error') {
            type = 'error';
          }

          const time = act.created_at || 'N/A';
          const text = `<strong>${act.title}</strong>${act.description ? `: ${act.description}` : ''} ${act.agent_name ? `by ${act.agent_name}` : ''}`;

          return { time, type, text };
        });
      }
    } catch (e) {
      console.error('Failed to fetch activity:', e);
    }
  }

  async function fetchRrCapacity() {
    try {
      const res = await apiCall('/analytics/rr-capacity');
      if (Array.isArray(res)) {
        rawRrTeams = res;
      }
    } catch (e) {
      console.error('Failed to fetch RR capacity:', e);
    }
  }

  async function loadAllData() {
    isLoading = true;
    try {
      await Promise.all([
        fetchKPIs(),
        fetchRevenue(),
        fetchLeaderboard(),
        fetchActivity(),
        fetchRrCapacity()
      ]);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      isLoading = false;
    }
  }

  $effect(() => {
    const range = selectedRange;
    const tenant = activeTenantId;
    loadAllData();
  });
</script>

<div class="analytics-view custom-scrollbar">
  <!-- Header row -->
  <header class="analytics-header">
    <div>
      <h2 class="view-title">Sales Dashboard</h2>
      <p class="view-subtitle">Real-time performance metrics for your retail network.</p>
    </div>
    
    <div class="filter-tabs">
      <button class="filter-tab {selectedRange === 'Today' ? 'active' : ''}" onclick={() => selectedRange = 'Today'}>Today</button>
      <button class="filter-tab {selectedRange === '7D' ? 'active' : ''}" onclick={() => selectedRange = '7D'}>7D</button>
      <button class="filter-tab {selectedRange === '30D' ? 'active' : ''}" onclick={() => selectedRange = '30D'}>30D</button>
      <div class="divider"></div>
      <button class="filter-btn-more">
        <span class="material-symbols-outlined text-[16px]">filter_list</span>
        More Filters
      </button>
    </div>
  </header>

  <!-- KPI Grid -->
  <div class="kpi-grid">
    {#each kpis as kpi}
      <div class="kpi-card">
        <div class="kpi-card-top">
          <div class="kpi-icon-box">
            <span class="material-symbols-outlined">{kpi.icon}</span>
          </div>
          {#if kpi.isUp !== null}
            <span class="kpi-trend {kpi.isUp ? 'trend-up' : 'trend-down'}">
              <span class="material-symbols-outlined text-[14px]">
                {kpi.isUp ? 'arrow_upward' : 'arrow_downward'}
              </span>
              {kpi.change}
            </span>
          {:else}
            <span class="kpi-trend-lbl">{kpi.change}</span>
          {/if}
        </div>
        <div class="kpi-card-bottom">
          <span class="kpi-lbl">{kpi.title}</span>
          <span class="kpi-val font-data-mono">{kpi.value}</span>
        </div>
      </div>
    {/each}
  </div>

  <!-- Primary Analytics Graphs -->
  <div class="charts-row">
    <!-- Revenue graph -->
    <div class="chart-container span-2">
      <div class="chart-header">
        <div>
          <h3 class="chart-title">Sales Volume Over Time</h3>
          <p class="chart-subtitle">Daily performance across all retail channels.</p>
        </div>
        <select class="chart-select">
          <option>Revenue</option>
          <option>Orders</option>
        </select>
      </div>

      <!-- Line chart SVG -->
      <div class="svg-chart-wrapper">
        <div class="grid-lines">
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
        
        <svg class="svg-canvas" viewBox="0 0 100 100" preserveAspectRatio="none">
          {#if linePath}
            <path 
              d={linePath} 
              fill="none" 
              stroke="var(--secondary)" 
              stroke-width="2" 
              vector-effect="non-scaling-stroke"
            ></path>
            <path 
              d={areaPath} 
              fill="url(#chart-gradient)" 
              opacity="0.1"
            ></path>
          {/if}
          <defs>
            <linearGradient id="chart-gradient" x1="0%" x2="0%" y1="0%" y2="100%">
              <stop offset="0%" stop-color="var(--secondary)" stop-opacity="1"></stop>
              <stop offset="100%" stop-color="var(--secondary)" stop-opacity="0"></stop>
            </linearGradient>
          </defs>
        </svg>

        <div class="chart-axis-labels">
          {#each displayLabels as label}
            <span>{label}</span>
          {/each}
        </div>
      </div>
    </div>

    <!-- Agent performance leaderboard -->
    <div class="chart-container">
      <h3 class="chart-title mb-6">Top Performing Agents</h3>
      <div class="leaderboard-list">
        {#each leaders as agent}
          <div class="leaderboard-row">
            <div class="leader-profile">
              <div class="leader-avatar">{agent.initial}</div>
              <div>
                <p class="leader-name">{agent.name}</p>
                <p class="leader-desc">{agent.orders} Orders ({selectedRange})</p>
              </div>
            </div>
            <div class="leader-stats">
              <p class="leader-amount font-data-mono">{agent.amount}</p>
              <div class="progress-bar-bg">
                <div class="progress-bar-fill" style="width: {agent.progress}%; background-color: {agent.color}"></div>
              </div>
            </div>
          </div>
        {/each}
      </div>
      <button class="btn-metrics-more">View All Metrics</button>
    </div>
  </div>

  <!-- Secondary Metrics Row -->
  <div class="charts-row">
    <!-- Live Activity Log -->
    <div class="chart-container">
      <div class="live-activity-header">
        <h3 class="chart-title">Live Activity</h3>
        <span class="live-pulse">
          <span class="pulse-ring"></span>
          <span class="pulse-core"></span>
        </span>
      </div>

      <div class="activity-timeline">
        {#each activities as act}
          <div class="activity-timeline-item">
            <div class="timeline-dot-border {act.type}"></div>
            <div class="timeline-body">
              <span class="timeline-time-lbl">{act.time}</span>
              <p class="timeline-text">{@html act.text}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Round Robin Queue stats -->
    <div class="chart-container span-2 round-robin-navy">
      <div class="rr-header">
        <div>
          <h3 class="rr-title">Round-Robin Performance</h3>
          <p class="rr-subtitle">Distribution of inbound inquiries per agent cluster.</p>
        </div>
        <div class="rr-icon">
          <span class="material-symbols-outlined text-[24px]">groups</span>
        </div>
      </div>

      <div class="rr-bars">
        {#each rrTeams as team}
          <div class="rr-bar-col">
            <div class="rr-bar-wrapper">
              <div class="rr-bar-fill" style="height: {team.value}%; background-color: {team.color}"></div>
            </div>
            <span class="rr-bar-name">{team.name}</span>
          </div>
        {/each}
      </div>

      <div class="rr-metrics-footer">
        <div>
          <p class="rr-foot-lbl">Avg. Capacity</p>
          <p class="rr-foot-val font-data-mono">{avgCapacity}</p>
        </div>
        <div>
          <p class="rr-foot-lbl">Online Agents</p>
          <p class="rr-foot-val font-data-mono">{totalOnlineAgents}</p>
        </div>
        <div>
          <p class="rr-foot-lbl">Active Chats</p>
          <p class="rr-foot-val font-data-mono">{totalActiveChats}</p>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .analytics-view {
    padding: var(--margin-desktop);
    overflow-y: auto;
    height: 100%;
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    gap: 24px;
    background-color: var(--vessel-light);
  }

  .analytics-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .view-title {
    font-size: 20px;
    font-weight: 700;
  }
  .view-subtitle {
    font-size: 13px;
    color: var(--on-surface-variant);
  }

  .filter-tabs {
    display: flex;
    align-items: center;
    background-color: var(--surface-container-low);
    border: 1px solid var(--border-subtle);
    padding: 3px;
    border-radius: var(--radius-md);
    gap: 2px;
  }
  .filter-tab {
    border: none;
    background: none;
    padding: 6px 16px;
    font-size: 12px;
    font-weight: 600;
    border-radius: var(--radius-sm);
    color: var(--on-surface-variant);
    cursor: pointer;
    transition: all 0.2s;
  }
  .filter-tab.active {
    background-color: white;
    color: var(--secondary);
    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  }
  .filter-tabs .divider {
    width: 1px;
    height: 16px;
    background-color: var(--border-subtle);
    margin: 0 4px;
  }
  .filter-btn-more {
    border: none;
    background: none;
    font-size: 12px;
    font-weight: 600;
    color: var(--on-surface-variant);
    padding: 6px 12px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* KPI layout */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
  .kpi-card {
    background-color: white;
    padding: 20px;
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: box-shadow 0.2s;
  }
  .kpi-card:hover {
    box-shadow: 0 4px 10px rgba(0,0,0,0.02);
  }
  .kpi-card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .kpi-icon-box {
    padding: 8px;
    background-color: rgba(0, 81, 213, 0.08);
    border-radius: var(--radius-md);
    color: var(--secondary);
    display: flex;
  }
  .kpi-icon-box .material-symbols-outlined {
    font-size: 20px;
  }
  .kpi-trend {
    font-size: 11px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .kpi-trend.trend-up {
    color: var(--action-green);
  }
  .kpi-trend.trend-down {
    color: var(--status-error);
  }
  .kpi-trend-lbl {
    font-size: 11px;
    color: var(--on-surface-variant);
    font-weight: 600;
  }
  .kpi-card-bottom {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .kpi-lbl {
    font-size: 11px;
    font-weight: 700;
    color: var(--on-surface-variant);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .kpi-val {
    font-size: 24px;
    font-weight: 700;
  }

  /* Grid layout charts */
  .charts-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }
  .chart-container {
    background-color: white;
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-xl);
    padding: 24px;
    display: flex;
    flex-direction: column;
  }
  .chart-container.span-2 {
    grid-column: span 2;
  }
  .chart-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 24px;
  }
  .chart-title {
    font-size: 15px;
    font-weight: 800;
    color: var(--on-surface);
  }
  .chart-subtitle {
    font-size: 12px;
    color: var(--on-surface-variant);
    margin-top: 2px;
  }
  .chart-select {
    border: none;
    background-color: var(--vessel-light);
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    border-radius: var(--radius-sm);
    outline: none;
  }

  /* SVG Line graph styles */
  .svg-chart-wrapper {
    position: relative;
    height: 180px;
    width: 100%;
    margin-top: 10px;
  }
  .grid-lines {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: none;
  }
  .grid-lines div {
    width: 100%;
    border-top: 1px dashed rgba(226, 232, 240, 0.8);
  }
  .svg-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .chart-axis-labels {
    position: absolute;
    bottom: -24px;
    left: 0;
    width: 100%;
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: var(--on-surface-variant);
  }

  /* Leaderboard list */
  .leaderboard-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    flex-grow: 1;
  }
  .leaderboard-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .leader-profile {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .leader-avatar {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-full);
    background-color: var(--vessel-light);
    border: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 12px;
    color: var(--secondary);
  }
  .leader-name {
    font-size: 13px;
    font-weight: 700;
  }
  .leader-desc {
    font-size: 11px;
    color: var(--on-surface-variant);
  }
  .leader-stats {
    text-align: right;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }
  .leader-amount {
    font-size: 13px;
    font-weight: 700;
  }
  .progress-bar-bg {
    width: 80px;
    height: 6px;
    background-color: var(--vessel-light);
    border-radius: var(--radius-full);
    overflow: hidden;
  }
  .progress-bar-fill {
    height: 100%;
    border-radius: var(--radius-full);
  }
  .btn-metrics-more {
    width: 100%;
    margin-top: 24px;
    padding: 8px;
    background: none;
    border: 1px solid rgba(0, 81, 213, 0.2);
    color: var(--secondary);
    border-radius: var(--radius-md);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.2s;
  }
  .btn-metrics-more:hover {
    background-color: rgba(0, 81, 213, 0.04);
  }

  /* Live Activity timeline */
  .live-activity-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }
  .live-pulse {
    position: relative;
    display: flex;
    width: 10px;
    height: 10px;
  }
  .pulse-ring {
    position: absolute;
    width: 100%;
    height: 100%;
    background-color: var(--action-green);
    border-radius: var(--radius-full);
    animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
    opacity: 0.75;
  }
  @keyframes ping {
    75%, 100% {
      transform: scale(2.5);
      opacity: 0;
    }
  }
  .pulse-core {
    position: relative;
    width: 10px;
    height: 10px;
    background-color: var(--action-green);
    border-radius: var(--radius-full);
  }
  .activity-timeline {
    position: relative;
    padding-left: 16px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    flex-grow: 1;
  }
  .activity-timeline::before {
    content: '';
    position: absolute;
    left: 3px;
    top: 6px;
    bottom: 6px;
    width: 1px;
    background-color: var(--border-subtle);
  }
  .activity-timeline-item {
    position: relative;
  }
  .timeline-dot-border {
    position: absolute;
    left: -17px;
    top: 5px;
    width: 8px;
    height: 8px;
    border-radius: var(--radius-full);
    background-color: white;
    border-width: 2px;
    border-style: solid;
    z-index: 10;
  }
  .timeline-dot-border.success { border-color: var(--action-green); }
  .timeline-dot-border.pending { border-color: var(--status-warning); }
  .timeline-dot-border.info { border-color: var(--secondary); }
  
  .timeline-time-lbl {
    font-size: 10px;
    color: var(--on-surface-variant);
  }
  .timeline-text {
    font-size: 12px;
    color: var(--on-surface);
    margin-top: 2px;
    line-height: 1.4;
  }

  /* Round Robin dark cards */
  .round-robin-navy {
    background-color: var(--vessel-navy);
    color: white;
    border: none;
    box-shadow: 0 10px 15px -3px rgba(30, 41, 59, 0.15);
  }
  .rr-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 24px;
  }
  .rr-title {
    font-size: 15px;
    font-weight: 800;
    color: white;
  }
  .rr-subtitle {
    font-size: 11px;
    color: rgba(255, 255, 255, 0.6);
    margin-top: 2px;
  }
  .rr-icon {
    padding: 8px;
    background-color: rgba(255, 255, 255, 0.1);
    border-radius: var(--radius-md);
  }

  .rr-bars {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    height: 110px;
    gap: 16px;
    padding: 0 12px;
    margin-top: auto;
  }
  .rr-bar-col {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    flex-grow: 1;
  }
  .rr-bar-wrapper {
    width: 100%;
    background-color: rgba(255, 255, 255, 0.1);
    height: 80px;
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
    overflow: hidden;
    display: flex;
    align-items: flex-end;
  }
  .rr-bar-fill {
    width: 100%;
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
    transition: height 0.6s ease;
  }
  .rr-bar-name {
    font-size: 10px;
    opacity: 0.6;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 64px;
  }

  .rr-metrics-footer {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    margin-top: 20px;
    padding-top: 16px;
    gap: 12px;
  }
  .rr-foot-lbl {
    font-size: 10px;
    opacity: 0.6;
  }
  .rr-foot-val {
    font-size: 15px;
    font-weight: 700;
    margin-top: 2px;
  }
</style>
