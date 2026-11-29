export interface UserLoginMetric {
  userId: string;
  userName: string;
  role?: 'teacher' | 'admin';
  count: number;
  lastLoginAt: number;
}

export interface UserToolUsageMetric {
  userId: string;
  userName: string;
  totalStarts: number;
  tools: Record<string, number>;
  lastActivityAt: number;
}

export interface PortalAnalyticsData {
  /** Sum of real personal portal logins (teacher + admin) */
  totalLogins: number;
  teacherLogins: number;
  adminLogins: number;
  guestLogins: number;
  totalToolLaunches: number;
  userLogins: Record<string, UserLoginMetric>;
  toolCounts: Record<string, number>;
  lastUsedAtByTool: Record<string, number>;
  userToolUsage: Record<string, UserToolUsageMetric>;
  updatedAt: number;
}

export const EMPTY_PORTAL_ANALYTICS: PortalAnalyticsData = {
  totalLogins: 0,
  teacherLogins: 0,
  adminLogins: 0,
  guestLogins: 0,
  totalToolLaunches: 0,
  userLogins: {},
  toolCounts: {},
  lastUsedAtByTool: {},
  userToolUsage: {},
  updatedAt: 0,
};
