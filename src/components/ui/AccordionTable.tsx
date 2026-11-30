import React, { useState, useCallback } from 'react';

export interface UseAccordionTableOptions {
  defaultExpandedKeys?: string[];
  multiExpand?: boolean;
}

export function useAccordionTable(options: UseAccordionTableOptions = {}) {
  const { defaultExpandedKeys = [], multiExpand = true } = options;

  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    defaultExpandedKeys.forEach(key => {
      initial[key] = true;
    });
    return initial;
  });

  const toggleKey = useCallback((key: string) => {
    setExpandedKeys(prev => {
      if (multiExpand) {
        return {
          ...prev,
          [key]: !prev[key],
        };
      }
      return {
        [key]: !prev[key],
      };
    });
  }, [multiExpand]);

  const setExpanded = useCallback((key: string, expanded: boolean) => {
    setExpandedKeys(prev => ({
      ...prev,
      [key]: expanded,
    }));
  }, []);

  const expandAll = useCallback((keys: string[]) => {
    const next: Record<string, boolean> = {};
    keys.forEach(k => {
      next[k] = true;
    });
    setExpandedKeys(next);
  }, []);

  const collapseAll = useCallback(() => {
    setExpandedKeys({});
  }, []);

  const isExpanded = useCallback((key: string) => !!expandedKeys[key], [expandedKeys]);

  return {
    expandedKeys,
    isExpanded,
    toggleKey,
    setExpanded,
    expandAll,
    collapseAll,
    setExpandedKeys,
  };
}

export interface AccordionToggleIconProps {
  isExpanded: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function AccordionToggleIcon({ isExpanded, className = '', style }: AccordionToggleIconProps) {
  return (
    <span
      className={`accordion-toggle-icon ${isExpanded ? 'is-expanded' : ''} ${className}`}
      style={style}
      aria-hidden="true"
    >
      ▶
    </span>
  );
}

export interface AccordionChildCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  label: React.ReactNode;
  treeSymbol?: string;
}

export function AccordionChildCell({
  label,
  treeSymbol = '└',
  className = '',
  children,
  ...props
}: AccordionChildCellProps) {
  return (
    <td className={`accordion-child-cell ${className}`} {...props}>
      <span className="accordion-tree-symbol">{treeSymbol}</span>
      {label}
      {children}
    </td>
  );
}
