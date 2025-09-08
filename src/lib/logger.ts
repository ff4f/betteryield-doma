// Logging system for risk management and execution monitoring
// Non-PII logging for error TX, latency API, and execution outcomes

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';

export interface LogEntry {
  timestamp?: number;
  level: LogLevel;
  category: string;
  message: string;
  data?: Record<string, any>;
  sessionId?: string;
  userId?: string; // Hashed/anonymized user identifier
}

export interface TransactionLog extends LogEntry {
  category: 'transaction';
  txHash?: string;
  tokenId?: string;
  domain?: string; // Domain name (non-PII)
  action: 'list' | 'bid' | 'cancel' | 'accept';
  value?: number;
  gasUsed?: number;
  gasPrice?: number;
  status: 'pending' | 'success' | 'failed' | 'timeout';
  errorCode?: string;
  errorMessage?: string;
  blockNumber?: number;
  confirmations?: number;
}

export interface APILatencyLog extends LogEntry {
  category: 'api_latency';
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  duration: number; // milliseconds
  status: number; // HTTP status code
  responseSize?: number; // bytes
  retryCount?: number;
  errorMessage?: string;
}

export interface ExecutionLog extends LogEntry {
  category: 'execution';
  operation: 'auto_list' | 'auto_bid' | 'rebalance' | 'risk_assessment';
  ordersProcessed: number;
  ordersSuccessful: number;
  ordersFailed: number;
  totalValue: number;
  duration: number; // milliseconds
  riskScore?: number;
  violationsCount?: number;
  slippageAvg?: number;
  gasUsedTotal?: number;
}

export interface RiskLog extends LogEntry {
  category: 'risk';
  violationType: string;
  severity: 'warning' | 'error' | 'critical';
  domain?: string;
  value?: number;
  limit?: number;
  riskScore: number;
  action: 'blocked' | 'warned' | 'allowed';
}

export interface PerformanceLog extends LogEntry {
  category: 'performance';
  component: string;
  operation: string;
  duration: number;
  memoryUsage?: number;
  renderCount?: number;
}

// Logger class
class Logger {
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;
  private sessionId: string;
  private userId?: string;
  private isProduction: boolean;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.isProduction = import.meta.env.PROD;
    
    // In production, we might want to send logs to a service
    if (this.isProduction) {
      this.setupProductionLogging();
    }
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private setupProductionLogging(): void {
    // Setup periodic log flushing to external service
    setInterval(() => {
      this.flushLogs();
    }, 30000); // Flush every 30 seconds

    // Flush logs before page unload
    window.addEventListener('beforeunload', () => {
      this.flushLogs();
    });
  }

  private addLog(entry: Omit<LogEntry, 'timestamp' | 'sessionId' | 'userId'>): void {
    const logEntry: LogEntry = {
      ...entry,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userId: this.userId
    };

    this.logs.push(logEntry);

    // Keep only the most recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output in development
    if (!this.isProduction) {
      this.consoleLog(logEntry);
    }

    // Send critical logs immediately
    if (entry.level === 'critical') {
      this.sendLogImmediate(logEntry);
    }
  }

  private consoleLog(entry: LogEntry): void {
    const timestamp = new Date(entry.timestamp).toISOString();
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.category}]`;
    
    switch (entry.level) {
      case 'debug':
        console.debug(prefix, entry.message, entry.data);
        break;
      case 'info':
        console.info(prefix, entry.message, entry.data);
        break;
      case 'warn':
        console.warn(prefix, entry.message, entry.data);
        break;
      case 'error':
      case 'critical':
        console.error(prefix, entry.message, entry.data);
        break;
    }
  }

  private async sendLogImmediate(entry: LogEntry): Promise<void> {
    if (!this.isProduction) return;
    
    try {
      // In a real implementation, send to your logging service
      // await fetch('/api/logs', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(entry)
      // });
      console.log('Would send critical log:', entry);
    } catch (error) {
      console.error('Failed to send critical log:', error);
    }
  }

  private async flushLogs(): Promise<void> {
    if (!this.isProduction || this.logs.length === 0) return;
    
    const logsToSend = [...this.logs];
    this.logs = [];
    
    try {
      // In a real implementation, batch send to your logging service
      // await fetch('/api/logs/batch', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(logsToSend)
      // });
      console.log('Would flush logs:', logsToSend.length, 'entries');
    } catch (error) {
      console.error('Failed to flush logs:', error);
      // Re-add logs if sending failed
      this.logs = [...logsToSend, ...this.logs];
    }
  }

  // Set user ID (should be hashed/anonymized)
  setUserId(userId: string): void {
    this.userId = userId;
  }

  // Generic logging methods
  debug(category: string, message: string, data?: Record<string, any>): void {
    this.addLog({ level: 'debug', category, message, data });
  }

  info(category: string, message: string, data?: Record<string, any>): void {
    this.addLog({ level: 'info', category, message, data });
  }

  warn(category: string, message: string, data?: Record<string, any>): void {
    this.addLog({ level: 'warn', category, message, data });
  }

  error(category: string, message: string, data?: Record<string, any>): void {
    this.addLog({ level: 'error', category, message, data });
  }

  critical(category: string, message: string, data?: Record<string, any>): void {
    this.addLog({ level: 'critical', category, message, data });
  }

  // Specialized logging methods
  logTransaction(log: Omit<TransactionLog, 'timestamp' | 'sessionId' | 'userId'>): void {
    this.addLog(log);
  }

  logAPILatency(log: Omit<APILatencyLog, 'timestamp' | 'sessionId' | 'userId'>): void {
    this.addLog(log);
  }

  logExecution(log: Omit<ExecutionLog, 'timestamp' | 'sessionId' | 'userId'>): void {
    this.addLog(log);
  }

  logRisk(log: Omit<RiskLog, 'timestamp' | 'sessionId' | 'userId'>): void {
    this.addLog(log);
  }

  logPerformance(log: Omit<PerformanceLog, 'timestamp' | 'sessionId' | 'userId'>): void {
    this.addLog(log);
  }

  // Get logs for debugging
  getLogs(category?: string, level?: LogLevel): LogEntry[] {
    let filteredLogs = this.logs;
    
    if (category) {
      filteredLogs = filteredLogs.filter(log => log.category === category);
    }
    
    if (level) {
      filteredLogs = filteredLogs.filter(log => log.level === level);
    }
    
    return filteredLogs;
  }

  // Get metrics
  getMetrics(): Record<string, any> {
    const now = Date.now();
    const last24h = now - (24 * 60 * 60 * 1000);
    const recentLogs = this.logs.filter(log => log.timestamp > last24h);
    
    const metrics = {
      totalLogs: this.logs.length,
      recentLogs: recentLogs.length,
      logsByLevel: {} as Record<LogLevel, number>,
      logsByCategory: {} as Record<string, number>,
      avgAPILatency: 0,
      transactionSuccessRate: 0,
      riskViolations: 0
    };
    
    // Count by level and category
    for (const log of recentLogs) {
      metrics.logsByLevel[log.level] = (metrics.logsByLevel[log.level] || 0) + 1;
      metrics.logsByCategory[log.category] = (metrics.logsByCategory[log.category] || 0) + 1;
    }
    
    // Calculate API latency
    const apiLogs = recentLogs.filter(log => log.category === 'api_latency') as APILatencyLog[];
    if (apiLogs.length > 0) {
      metrics.avgAPILatency = apiLogs.reduce((sum, log) => sum + log.duration, 0) / apiLogs.length;
    }
    
    // Calculate transaction success rate
    const txLogs = recentLogs.filter(log => log.category === 'transaction') as TransactionLog[];
    if (txLogs.length > 0) {
      const successfulTx = txLogs.filter(log => log.status === 'success').length;
      metrics.transactionSuccessRate = (successfulTx / txLogs.length) * 100;
    }
    
    // Count risk violations
    const riskLogs = recentLogs.filter(log => log.category === 'risk') as RiskLog[];
    metrics.riskViolations = riskLogs.filter(log => log.action === 'blocked').length;
    
    return metrics;
  }

  // Clear logs (for testing)
  clearLogs(): void {
    this.logs = [];
  }
}

// Global logger instance
export const logger = new Logger();

// Utility functions for common logging patterns
export const logTransactionStart = (action: TransactionLog['action'], tokenId: string, domain?: string) => {
  logger.logTransaction({
    level: 'info',
    category: 'transaction',
    message: `Transaction ${action} started`,
    action,
    tokenId,
    domain,
    status: 'pending'
  });
};

export const logTransactionSuccess = (txHash: string, action: TransactionLog['action'], tokenId: string, gasUsed?: number) => {
  logger.logTransaction({
    level: 'info',
    category: 'transaction',
    message: `Transaction ${action} successful`,
    txHash,
    action,
    tokenId,
    status: 'success',
    gasUsed
  });
};

export const logTransactionError = (action: TransactionLog['action'], tokenId: string, error: string, errorCode?: string) => {
  logger.logTransaction({
    level: 'error',
    category: 'transaction',
    message: `Transaction ${action} failed`,
    action,
    tokenId,
    status: 'failed',
    errorMessage: error,
    errorCode
  });
};

export const logAPICall = async <T>(endpoint: string, method: APILatencyLog['method'], apiCall: () => Promise<T>): Promise<T> => {
  const startTime = Date.now();
  let status = 200;
  let errorMessage: string | undefined;
  
  try {
    const result = await apiCall();
    return result;
  } catch (error: any) {
    status = error.status || 500;
    errorMessage = error.message;
    throw error;
  } finally {
    const duration = Date.now() - startTime;
    
    logger.logAPILatency({
      level: status >= 400 ? 'error' : 'info',
      category: 'api_latency',
      message: `API call to ${endpoint}`,
      endpoint,
      method,
      duration,
      status,
      errorMessage
    });
  }
};

export const logExecutionSession = (operation: ExecutionLog['operation'], metrics: Omit<ExecutionLog, 'level' | 'category' | 'message' | 'operation'>) => {
  logger.logExecution({
    level: metrics.ordersFailed > 0 ? 'warn' : 'info',
    category: 'execution',
    message: `Execution session completed: ${operation}`,
    operation,
    ...metrics
  });
};

export const logRiskViolation = (violationType: string, severity: RiskLog['severity'], action: RiskLog['action'], details?: Partial<RiskLog>) => {
  logger.logRisk({
    level: severity === 'critical' ? 'critical' : severity === 'error' ? 'error' : 'warn',
    category: 'risk',
    message: `Risk violation: ${violationType}`,
    violationType,
    severity,
    action,
    riskScore: 0,
    ...details
  });
};

// Performance monitoring hook
export const usePerformanceLogger = (component: string) => {
  const logRender = (operation: string, duration: number) => {
    logger.logPerformance({
      level: 'debug',
      category: 'performance',
      message: `${component} ${operation}`,
      component,
      operation,
      duration
    });
  };

  return { logRender };
};

export default logger;