import React from 'react';
import { AlertTriangle, Shield, XCircle, AlertCircle } from 'lucide-react';
import { RiskViolation, RiskAssessment, isHighRisk } from '../lib/risk';

interface RiskWarningProps {
  assessment: RiskAssessment;
  onAccept?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
  className?: string;
}

const getSeverityIcon = (severity: RiskViolation['severity']) => {
  switch (severity) {
    case 'critical':
      return <XCircle className="w-5 h-5 text-red-500" />;
    case 'error':
      return <AlertTriangle className="w-5 h-5 text-red-500" />;
    case 'warning':
      return <AlertCircle className="w-5 h-5 text-yellow-500" />;
    default:
      return <Shield className="w-5 h-5 text-blue-500" />;
  }
};

const getSeverityColor = (severity: RiskViolation['severity']) => {
  switch (severity) {
    case 'critical':
      return 'border-red-500 bg-red-50';
    case 'error':
      return 'border-red-400 bg-red-50';
    case 'warning':
      return 'border-yellow-400 bg-yellow-50';
    default:
      return 'border-blue-400 bg-blue-50';
  }
};

const RiskViolationItem: React.FC<{ violation: RiskViolation }> = ({ violation }) => {
  return (
    <div className={`p-3 rounded-lg border-l-4 ${getSeverityColor(violation.severity)}`}>
      <div className="flex items-start space-x-3">
        {getSeverityIcon(violation.severity)}
        <div className="flex-1">
          <div className="flex items-center space-x-2">
            <span className="font-medium text-gray-900">
              {violation.type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
            </span>
            <span className={`px-2 py-1 text-xs rounded-full ${
              violation.severity === 'critical' ? 'bg-red-100 text-red-800' :
              violation.severity === 'error' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {violation.severity.toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-gray-700 mt-1">{violation.message}</p>
          {violation.suggestion && (
            <p className="text-sm text-gray-600 mt-2 italic">
              💡 {violation.suggestion}
            </p>
          )}
          {(violation.value !== undefined && violation.limit !== undefined) && (
            <div className="text-xs text-gray-500 mt-2">
              Current: {violation.value} | Limit: {violation.limit}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const RiskScoreIndicator: React.FC<{ score: number }> = ({ score }) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-red-600 bg-red-100';
    if (score >= 60) return 'text-orange-600 bg-orange-100';
    if (score >= 40) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'High Risk';
    if (score >= 60) return 'Medium-High Risk';
    if (score >= 40) return 'Medium Risk';
    if (score >= 20) return 'Low-Medium Risk';
    return 'Low Risk';
  };

  return (
    <div className="flex items-center space-x-3">
      <div className="flex-1">
        <div className="flex justify-between text-sm mb-1">
          <span>Risk Score</span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getScoreColor(score)}`}>
            {getScoreLabel(score)}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              score >= 80 ? 'bg-red-500' :
              score >= 60 ? 'bg-orange-500' :
              score >= 40 ? 'bg-yellow-500' :
              'bg-green-500'
            }`}
            style={{ width: `${Math.min(score, 100)}%` }}
          />
        </div>
      </div>
      <div className="text-lg font-bold text-gray-700">
        {score}/100
      </div>
    </div>
  );
};

export const RiskWarning: React.FC<RiskWarningProps> = ({ 
  assessment, 
  onAccept, 
  onCancel, 
  showActions = true,
  className = '' 
}) => {
  const allViolations = [...assessment.violations, ...assessment.warnings];
  const highRisk = isHighRisk(assessment);
  const criticalViolations = assessment.violations.filter(v => v.severity === 'critical');
  const errorViolations = assessment.violations.filter(v => v.severity === 'error');
  
  if (allViolations.length === 0) {
    return (
      <div className={`p-4 bg-green-50 border border-green-200 rounded-lg ${className}`}>
        <div className="flex items-center space-x-3">
          <Shield className="w-6 h-6 text-green-500" />
          <div>
            <h3 className="font-medium text-green-900">Risk Assessment Passed</h3>
            <p className="text-sm text-green-700">All risk checks passed successfully.</p>
          </div>
        </div>
        <div className="mt-3">
          <RiskScoreIndicator score={assessment.riskScore} />
        </div>
      </div>
    );
  }

  return (
    <div className={`p-4 border rounded-lg ${highRisk ? 'border-red-300 bg-red-50' : 'border-yellow-300 bg-yellow-50'} ${className}`}>
      <div className="flex items-start space-x-3 mb-4">
        {highRisk ? (
          <XCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-0.5" />
        )}
        <div className="flex-1">
          <h3 className={`font-medium ${highRisk ? 'text-red-900' : 'text-yellow-900'}`}>
            {highRisk ? 'High Risk Detected' : 'Risk Warning'}
          </h3>
          <p className={`text-sm ${highRisk ? 'text-red-700' : 'text-yellow-700'}`}>
            {criticalViolations.length > 0 && (
              `${criticalViolations.length} critical issue${criticalViolations.length > 1 ? 's' : ''} detected. `
            )}
            {errorViolations.length > 0 && (
              `${errorViolations.length} error${errorViolations.length > 1 ? 's' : ''} found. `
            )}
            {assessment.warnings.length > 0 && (
              `${assessment.warnings.length} warning${assessment.warnings.length > 1 ? 's' : ''} issued.`
            )}
          </p>
        </div>
      </div>

      <div className="mb-4">
        <RiskScoreIndicator score={assessment.riskScore} />
      </div>

      <div className="space-y-3 mb-4">
        {allViolations.map((violation, index) => (
          <RiskViolationItem key={index} violation={violation} />
        ))}
      </div>

      {showActions && (onAccept || onCancel) && (
        <div className="flex justify-end space-x-3 pt-3 border-t border-gray-200">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </button>
          )}
          {onAccept && !highRisk && (
            <button
              onClick={onAccept}
              className="px-4 py-2 text-sm font-medium text-white bg-yellow-600 border border-transparent rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
            >
              Accept Risk & Continue
            </button>
          )}
          {onAccept && highRisk && (
            <button
              onClick={onAccept}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              disabled={criticalViolations.length > 0}
            >
              {criticalViolations.length > 0 ? 'Cannot Proceed' : 'Accept High Risk'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// Hook for risk assessment
export const useRiskAssessment = () => {
  const [assessment, setAssessment] = React.useState<RiskAssessment | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  const assessRisk = React.useCallback(async (orders: any[]) => {
    setIsLoading(true);
    try {
      // This would typically call your risk engine
      // For now, we'll simulate an assessment
      const mockAssessment: RiskAssessment = {
        passed: true,
        violations: [],
        warnings: [],
        riskScore: 25
      };
      setAssessment(mockAssessment);
      return mockAssessment;
    } catch (error) {
      console.error('Risk assessment failed:', error);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    assessment,
    isLoading,
    assessRisk,
    clearAssessment: () => setAssessment(null)
  };
};

export default RiskWarning;