// Mock Supabase client for offline development/testing
// This is a temporary solution when real Supabase is unreachable

interface MockUser {
  id: string;
  email: string;
  user_metadata: {
    display_name?: string;
  };
}

interface MockSession {
  user: MockUser;
  access_token: string;
}

interface MockAuthResponse {
  data: {
    user: MockUser | null;
    session: MockSession | null;
  };
  error: { message: string } | null;
}

class MockSupabaseAuth {
  private users: Map<string, { email: string; password: string; metadata: any }> = new Map();
  private sessions: Map<string, MockSession> = new Map();
  private currentSession: MockSession | null = null;

  constructor() {
    // Initialize with a test user
    this.users.set('test@example.com:password123', {
      email: 'test@example.com',
      password: 'password123',
      metadata: { display_name: 'Test User' }
    });
  }

  async signUp({ email, password, options }: any): Promise<MockAuthResponse> {
    try {
      const key = `${email}:${password}`;
      
      if (this.users.has(key)) {
        return {
          data: { user: null, session: null },
          error: { message: 'User already exists' }
        };
      }

      const user: MockUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        user_metadata: {
          display_name: options?.data?.display_name || email.split('@')[0]
        }
      };

      this.users.set(key, {
        email,
        password,
        metadata: user.user_metadata
      });

      const session: MockSession = {
        user,
        access_token: Math.random().toString(36).substr(2, 50)
      };

      this.sessions.set(user.id, session);
      this.currentSession = session;
      localStorage.setItem('mock_auth_session', JSON.stringify(session));

      return { user, session, error: null };
    } catch (error: any) {
      return {
        data: { user: null, session: null },
        error: { message: error.message }
      };
    }
  }

  async signInWithPassword({ email, password }: any): Promise<MockAuthResponse> {
    try {
      const key = `${email}:${password}`;
      const userData = this.users.get(key);

      if (!userData) {
        return {
          data: { user: null, session: null },
          error: { message: 'Invalid email or password' }
        };
      }

      const user: MockUser = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        user_metadata: userData.metadata
      };

      const session: MockSession = {
        user,
        access_token: Math.random().toString(36).substr(2, 50)
      };

      this.sessions.set(user.id, session);
      this.currentSession = session;
      localStorage.setItem('mock_auth_session', JSON.stringify(session));

      return { user, session, error: null };
    } catch (error: any) {
      return {
        data: { user: null, session: null },
        error: { message: error.message }
      };
    }
  }

  async signOut(): Promise<void> {
    this.currentSession = null;
    localStorage.removeItem('mock_auth_session');
  }

  async getSession(): Promise<{ data: { session: MockSession | null } }> {
    const stored = localStorage.getItem('mock_auth_session');
    return {
      data: {
        session: stored ? JSON.parse(stored) : null
      }
    };
  }

  onAuthStateChange(callback: (event: string, session: MockSession | null) => void) {
    const handler = () => callback('INITIAL_SESSION', this.currentSession);
    // Call it synchronously in next tick
    Promise.resolve().then(handler);

    return {
      data: {
        subscription: {
          unsubscribe: () => {}
        }
      }
    };
  }
}

export const mockSupabaseAuth = new MockSupabaseAuth();
