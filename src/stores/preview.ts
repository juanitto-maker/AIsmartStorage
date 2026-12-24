// ============================================================================
// Preview Store - Manages organization plan preview state
//
// Preview only: nothing here (or anywhere else in the app) moves, renames or
// deletes a file. There is deliberately no "apply" until real file operations
// exist. See docs/FILE-OPS-PLAN.md.
// ============================================================================

import { createSignal, createMemo } from 'solid-js';
import type {
  OrganizationPlan,
  OrganizationConfig,
  OrganizationRule,
} from '../types';
import {
  generateOrganizationPlan,
  groupOperationsByFolder,
  calculatePlanStats,
} from '../utils/organizer';
import { fileStore } from './files';

// State
const [currentPlan, setCurrentPlan] = createSignal<OrganizationPlan | null>(null);
const [isPreviewVisible, setIsPreviewVisible] = createSignal(false);
const [selectedRule, setSelectedRule] = createSignal<OrganizationRule>('byType');
const [expandedPreviewFolders, setExpandedPreviewFolders] = createSignal<Set<string>>(
  new Set()
);

// Computed
const planStats = createMemo(() => {
  const plan = currentPlan();
  if (!plan) return null;
  return calculatePlanStats(plan);
});

const groupedOperations = createMemo(() => {
  const plan = currentPlan();
  if (!plan) return {};
  return groupOperationsByFolder(plan.operations);
});

const hasChanges = createMemo(() => {
  const plan = currentPlan();
  return plan !== null && plan.operations.length > 0;
});

/**
 * Generate a preview for the selected organization rule
 */
function generatePreview(rule?: OrganizationRule): void {
  const ruleToUse = rule || selectedRule();
  setSelectedRule(ruleToUse);

  const config: OrganizationConfig = {
    rule: ruleToUse,
    options: {
      dateFormat: 'year-month',
      sizeThresholds: {
        small: 1024 * 1024, // 1 MB
        medium: 100 * 1024 * 1024, // 100 MB
      },
    },
  };

  // Get files to organize
  const files = fileStore.files();

  // Generate the plan
  const plan = generateOrganizationPlan(files, config);

  setCurrentPlan(plan);
  setIsPreviewVisible(true);

  // Auto-expand all preview folders
  const folderIds = new Set(plan.newFolders);
  setExpandedPreviewFolders(folderIds);
}

/**
 * Cancel/dismiss the current preview
 */
function cancelPreview(): void {
  setCurrentPlan(null);
  setIsPreviewVisible(false);
}

/**
 * Toggle preview folder expansion
 */
function togglePreviewFolder(folderName: string): void {
  setExpandedPreviewFolders((prev) => {
    const next = new Set(prev);
    if (next.has(folderName)) {
      next.delete(folderName);
    } else {
      next.add(folderName);
    }
    return next;
  });
}

/**
 * Reset to show original file structure
 */
function resetPreview(): void {
  fileStore.refreshFiles();
  cancelPreview();
}

// Export store
export const previewStore = {
  // State
  currentPlan,
  isPreviewVisible,
  selectedRule,
  expandedPreviewFolders,

  // Computed
  planStats,
  groupedOperations,
  hasChanges,

  // Actions
  setSelectedRule,
  generatePreview,
  cancelPreview,
  togglePreviewFolder,
  resetPreview,
};
