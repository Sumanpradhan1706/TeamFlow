import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiCredentialsInterceptor, isTeamFlowApiRequest } from './api-credentials.interceptor';

describe('apiCredentialsInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiCredentialsInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('sets withCredentials=true for TeamFlow /api requests', () => {
    http.get('/api/projects').subscribe();
    const req = httpMock.expectOne('/api/projects');
    expect(req.request.withCredentials).toBe(true);
    req.flush({ success: true, data: [] });
  });

  it('does not set withCredentials for external URLs', () => {
    http.get('https://external.example.com/api/projects').subscribe();
    const req = httpMock.expectOne('https://external.example.com/api/projects');
    expect(req.request.withCredentials).toBe(false);
    req.flush({});
  });

  it('rejects protocol-relative URLs when base is relative', () => {
    expect(isTeamFlowApiRequest('//evil.com/api/auth/me', '/api')).toBe(false);
    expect(isTeamFlowApiRequest('/api/auth/me', '/api')).toBe(true);
    expect(isTeamFlowApiRequest('/apiv2/test', '/api')).toBe(false);
  });
});
