import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, HealthResponse, InfoResponse } from './services/api.service';
import { interval, Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';

type Status = 'idle' | 'loading' | 'ok' | 'error';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page">

      <!-- Header -->
      <header class="header">
        <div class="header-inner">
          <div class="logo">
            <span class="logo-dot"></span>
            <span class="logo-text">HelloApi</span>
            <span class="badge" [class.badge-green]="healthStatus === 'ok'"
                  [class.badge-red]="healthStatus === 'error'"
                  [class.badge-amber]="healthStatus === 'loading' || healthStatus === 'idle'">
              {{ healthStatus === 'ok' ? 'API online' : healthStatus === 'error' ? 'API offline' : 'checking...' }}
            </span>
          </div>
          <div class="header-meta">
            <span class="meta-text">Angular + ASP.NET Core · Ubuntu Docker Lab</span>
          </div>
        </div>
      </header>

      <!-- Hero -->
      <section class="hero">
        <h1 class="hero-title">Full-Stack in a Container</h1>
        <p class="hero-sub">Angular frontend · ASP.NET Core API · Nginx reverse proxy · Ubuntu Docker</p>
        <div class="arch-pills">
          <span class="pill">Browser :8080</span>
          <span class="arrow">→</span>
          <span class="pill">Nginx :80</span>
          <span class="arrow">→</span>
          <span class="pill">Angular /</span>
          <span class="pipe">|</span>
          <span class="pill accent">API /api/</span>
          <span class="arrow">→</span>
          <span class="pill">.NET :5000</span>
        </div>
      </section>

      <!-- Cards grid -->
      <main class="main">

        <!-- Health card -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-row">
              <span class="card-icon">♥</span>
              <h2 class="card-title">GET /api/health</h2>
            </div>
            <button class="btn" (click)="checkHealth()" [disabled]="healthStatus === 'loading'">
              {{ healthStatus === 'loading' ? 'Checking…' : 'Check' }}
            </button>
          </div>

          <div class="status-row" *ngIf="healthStatus !== 'idle'">
            <span class="dot" [class.dot-green]="healthStatus === 'ok'"
                  [class.dot-red]="healthStatus === 'error'"
                  [class.dot-amber]="healthStatus === 'loading'"></span>
            <span>{{ healthStatus === 'ok' ? 'Healthy' : healthStatus === 'error' ? 'Unreachable' : 'Requesting…' }}</span>
          </div>

          <div class="json-block" *ngIf="healthData">
            <pre>{{ healthData | json }}</pre>
          </div>
          <p class="error-msg" *ngIf="healthError">{{ healthError }}</p>

          <div class="uptime-bar" *ngIf="healthData">
            <span class="uptime-label">Uptime</span>
            <span class="uptime-value mono">{{ formatUptime(healthData.uptime) }}</span>
          </div>
        </div>

        <!-- Hello card -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-row">
              <span class="card-icon">👋</span>
              <h2 class="card-title">GET /api/hello</h2>
            </div>
            <button class="btn" (click)="sayHello()" [disabled]="helloStatus === 'loading'">
              {{ helloStatus === 'loading' ? 'Sending…' : 'Say hello' }}
            </button>
          </div>

          <div class="input-row">
            <label class="input-label">Your name (optional)</label>
            <input class="text-input" [(ngModel)]="helloName" placeholder="e.g. Student"
                   (keyup.enter)="sayHello()" />
          </div>

          <div class="json-block" *ngIf="helloData">
            <pre>{{ helloData | json }}</pre>
          </div>
          <p class="error-msg" *ngIf="helloError">{{ helloError }}</p>
        </div>

        <!-- Info card - full width -->
        <div class="card card-full">
          <div class="card-header">
            <div class="card-title-row">
              <span class="card-icon">ℹ</span>
              <h2 class="card-title">GET /api/info</h2>
            </div>
            <button class="btn" (click)="loadInfo()" [disabled]="infoStatus === 'loading'">
              {{ infoStatus === 'loading' ? 'Loading…' : 'Load info' }}
            </button>
          </div>

          <div class="info-grid" *ngIf="infoData">
            <div class="info-row"><span class="info-key">App</span><span class="info-val">{{ infoData.app }} v{{ infoData.version }}</span></div>
            <div class="info-row"><span class="info-key">Runtime</span><span class="info-val mono">{{ infoData.runtime }}</span></div>
            <div class="info-row"><span class="info-key">OS</span><span class="info-val mono">{{ infoData.os }}</span></div>
            <div class="info-row"><span class="info-key">Machine</span><span class="info-val mono">{{ infoData.machine }}</span></div>
            <div class="info-row"><span class="info-key">Uptime</span><span class="info-val">{{ infoData.uptime.formatted }}</span></div>
            <div class="info-row"><span class="info-key">Started</span><span class="info-val mono">{{ infoData.startedAt | date:'medium' }}</span></div>
          </div>

          <div *ngIf="infoData">
            <p class="endpoints-label">Available endpoints</p>
            <div class="endpoint-list">
              <code *ngFor="let ep of infoData.endpoints" class="endpoint">{{ ep }}</code>
            </div>
          </div>

          <p class="error-msg" *ngIf="infoError">{{ infoError }}</p>
          <p class="placeholder-text" *ngIf="infoStatus === 'idle'">Click "Load info" to see server environment details.</p>
        </div>

      </main>

      <!-- Footer -->
      <footer class="footer">
        <p>Ubuntu Container Full-Stack Lab · Angular {{angularVersion}} · Auto-refresh every 30s</p>
      </footer>

    </div>
  `,
  styles: [`
    .page { min-height: 100vh; display: flex; flex-direction: column; }

    /* Header */
    .header { border-bottom: 1px solid var(--border); padding: 14px 0; }
    .header-inner { max-width: 960px; margin: 0 auto; padding: 0 24px;
      display: flex; align-items: center; justify-content: space-between; }
    .logo { display: flex; align-items: center; gap: 10px; }
    .logo-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--accent); }
    .logo-text { font-weight: 600; font-size: 16px; }
    .badge { font-size: 11px; font-weight: 500; padding: 2px 10px; border-radius: 99px;
      background: rgba(255,255,255,0.06); color: var(--text-muted); }
    .badge-green { background: rgba(34,197,94,0.15); color: var(--green); }
    .badge-red { background: rgba(239,68,68,0.15); color: var(--red); }
    .badge-amber { background: rgba(245,158,11,0.15); color: var(--amber); }
    .meta-text { font-size: 12px; color: var(--text-muted); }

    /* Hero */
    .hero { max-width: 960px; margin: 0 auto; padding: 56px 24px 32px; text-align: center; }
    .hero-title { font-size: 36px; font-weight: 600; letter-spacing: -0.5px; margin-bottom: 10px; }
    .hero-sub { color: var(--text-muted); font-size: 15px; margin-bottom: 28px; }
    .arch-pills { display: flex; align-items: center; justify-content: center;
      flex-wrap: wrap; gap: 6px; font-size: 13px; }
    .pill { background: var(--surface); border: 1px solid var(--border);
      border-radius: 6px; padding: 4px 12px; font-family: 'JetBrains Mono', monospace; }
    .pill.accent { background: rgba(99,102,241,0.15); border-color: rgba(99,102,241,0.4);
      color: var(--accent-light); }
    .arrow, .pipe { color: var(--text-muted); font-size: 12px; }

    /* Main grid */
    .main { max-width: 960px; margin: 0 auto; padding: 0 24px 48px;
      display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

    /* Cards */
    .card { background: var(--surface); border: 1px solid var(--border);
      border-radius: 12px; padding: 24px; display: flex; flex-direction: column; gap: 16px; }
    .card-full { grid-column: 1 / -1; }
    .card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .card-title-row { display: flex; align-items: center; gap: 10px; }
    .card-icon { font-size: 18px; line-height: 1; }
    .card-title { font-size: 14px; font-weight: 500; font-family: 'JetBrains Mono', monospace;
      color: var(--accent-light); }

    /* Button */
    .btn { padding: 6px 16px; border-radius: 7px; border: 1px solid var(--border);
      background: var(--surface2); color: var(--text); font-size: 13px; font-weight: 500;
      cursor: pointer; white-space: nowrap; transition: background 0.15s; flex-shrink: 0; }
    .btn:hover:not(:disabled) { background: rgba(99,102,241,0.2); border-color: rgba(99,102,241,0.4); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }

    /* Status */
    .status-row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-muted); }
    .dot-green { background: var(--green); box-shadow: 0 0 6px var(--green); }
    .dot-red { background: var(--red); }
    .dot-amber { background: var(--amber); }

    /* JSON output */
    .json-block { background: #0d0f18; border: 1px solid var(--border); border-radius: 8px;
      padding: 14px 16px; overflow-x: auto; }
    .json-block pre { font-family: 'JetBrains Mono', monospace; font-size: 12px;
      color: #a5b4fc; line-height: 1.6; white-space: pre-wrap; }
    .error-msg { font-size: 13px; color: var(--red); }
    .placeholder-text { font-size: 13px; color: var(--text-muted); }

    /* Uptime bar */
    .uptime-bar { display: flex; justify-content: space-between; align-items: center;
      font-size: 13px; border-top: 1px solid var(--border); padding-top: 12px; }
    .uptime-label { color: var(--text-muted); }
    .uptime-value { color: var(--green); }

    /* Input */
    .input-row { display: flex; flex-direction: column; gap: 6px; }
    .input-label { font-size: 12px; color: var(--text-muted); }
    .text-input { background: var(--surface2); border: 1px solid var(--border);
      border-radius: 7px; padding: 8px 12px; color: var(--text); font-size: 14px;
      font-family: inherit; outline: none; width: 100%; }
    .text-input:focus { border-color: rgba(99,102,241,0.5); }

    /* Info grid */
    .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 0; }
    .info-row { display: flex; justify-content: space-between; align-items: center;
      padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 13px; gap: 12px; }
    .info-key { color: var(--text-muted); white-space: nowrap; }
    .info-val { font-size: 12px; text-align: right; word-break: break-all; }

    /* Endpoints */
    .endpoints-label { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
    .endpoint-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    .endpoint { background: #0d0f18; border: 1px solid var(--border); border-radius: 6px;
      padding: 4px 10px; font-size: 12px; color: #a5b4fc; }

    /* Footer */
    .footer { margin-top: auto; border-top: 1px solid var(--border); padding: 16px 24px;
      text-align: center; font-size: 12px; color: var(--text-muted); }

    @media (max-width: 640px) {
      .main { grid-template-columns: 1fr; }
      .card-full { grid-column: 1; }
      .hero-title { font-size: 26px; }
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  angularVersion = '17';

  healthStatus: Status = 'idle';
  healthData: HealthResponse | null = null;
  healthError = '';

  helloStatus: Status = 'idle';
  helloData: any = null;
  helloError = '';
  helloName = '';

  infoStatus: Status = 'idle';
  infoData: InfoResponse | null = null;
  infoError = '';

  private refreshSub?: Subscription;

  constructor(private api: ApiService) {}

  ngOnInit() {
    // Auto-check health on load
    this.checkHealth();
    // Auto-refresh every 30 seconds
    this.refreshSub = interval(30000).pipe(
      switchMap(() => this.api.getHealth())
    ).subscribe({
      next: data => { this.healthData = data; this.healthStatus = 'ok'; },
      error: () => { this.healthStatus = 'error'; }
    });
  }

  ngOnDestroy() {
    this.refreshSub?.unsubscribe();
  }

  checkHealth() {
    this.healthStatus = 'loading';
    this.healthError = '';
    this.api.getHealth().subscribe({
      next: data => { this.healthData = data; this.healthStatus = 'ok'; },
      error: err => {
        this.healthStatus = 'error';
        this.healthError = 'Cannot reach API. Is the .NET backend running on port 5000?';
      }
    });
  }

  sayHello() {
    this.helloStatus = 'loading';
    this.helloError = '';
    this.api.getHello(this.helloName).subscribe({
      next: data => { this.helloData = data; this.helloStatus = 'ok'; },
      error: () => {
        this.helloStatus = 'error';
        this.helloError = 'Cannot reach API. Is the .NET backend running?';
      }
    });
  }

  loadInfo() {
    this.infoStatus = 'loading';
    this.infoError = '';
    this.api.getInfo().subscribe({
      next: data => { this.infoData = data; this.infoStatus = 'ok'; },
      error: () => {
        this.infoStatus = 'error';
        this.infoError = 'Cannot reach API.';
      }
    });
  }

  formatUptime(seconds: number): string {
    if (seconds < 60) return `${Math.floor(seconds)}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  }
}
