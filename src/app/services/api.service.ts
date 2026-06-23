import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// In production (inside Docker via Nginx), all /api calls are proxied
// to the .NET backend running on port 5000.
// In local dev, proxy.conf.json handles forwarding.
const BASE = '/api';

export interface HealthResponse {
  status: string;
  timestamp: string;
  uptime: number;
  environment: string;
}

export interface HelloResponse {
  message: string;
  from: string;
  dotnetVersion: string;
  timestamp: string;
}

export interface InfoResponse {
  app: string;
  version: string;
  description: string;
  runtime: string;
  os: string;
  machine: string;
  startedAt: string;
  uptime: { totalSeconds: number; formatted: string };
  endpoints: string[];
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${BASE}/health`);
  }

  getHello(name = ''): Observable<HelloResponse> {
    const params = name ? `?name=${encodeURIComponent(name)}` : '';
    return this.http.get<HelloResponse>(`${BASE}/hello${params}`);
  }

  getInfo(): Observable<InfoResponse> {
    return this.http.get<InfoResponse>(`${BASE}/info`);
  }
}
