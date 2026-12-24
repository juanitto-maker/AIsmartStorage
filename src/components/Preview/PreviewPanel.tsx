// ============================================================================
// PreviewPanel Component - Shows proposed file organization changes
// ============================================================================

import { Component, Show, For, createMemo } from 'solid-js';
import { previewStore } from '../../stores';
import { formatFileSize } from '../../utils/fileTypes';
import {
  FolderIcon,
  FileIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  XIcon,
  ArrowRightIcon,
  LayoutIcon,
} from '../Common/Icons';
import type { MoveOperation } from '../../types';

export const PreviewPanel: Component = () => {
  const plan = () => previewStore.currentPlan();
  const stats = () => previewStore.planStats();
  const groupedOps = () => previewStore.groupedOperations();
  const isVisible = () => previewStore.isPreviewVisible();
  const expandedFolders = () => previewStore.expandedPreviewFolders();

  const handleCancel = () => {
    previewStore.cancelPreview();
  };

  return (
    <div class="flex flex-col h-full bg-dark-900">
      {/* Header */}
      <div class="flex-shrink-0 p-3 border-b border-dark-700">
        <div class="flex items-center gap-2">
          <LayoutIcon size={20} class="text-accent-secondary" />
          <h2 class="text-sm font-semibold text-dark-100">Preview</h2>
        </div>
      </div>

      {/* Content */}
      <div class="flex-1 overflow-y-auto p-3">
        <Show
          when={isVisible() && plan()}
          fallback={<EmptyState />}
        >
          {/* Plan summary */}
          <div class="mb-4 p-3 bg-dark-800 rounded-lg border border-dark-700">
            <h3 class="text-sm font-medium text-dark-100 mb-2">
              {plan()?.name}
            </h3>
            <p class="text-xs text-dark-400 mb-3">
              {plan()?.description}
            </p>
            <div class="flex items-center gap-4 text-xs text-dark-400">
              <span class="flex items-center gap-1">
                <FileIcon size={14} />
                {plan()?.affectedFiles} files
              </span>
              <span class="flex items-center gap-1">
                <FolderIcon size={14} />
                {plan()?.newFolders.length} proposed folders
              </span>
              <Show when={stats()}>
                <span>{formatFileSize(stats()!.totalSize)}</span>
              </Show>
            </div>
          </div>

          {/* Grouped operations */}
          <div class="space-y-2">
            <For each={Object.entries(groupedOps())}>
              {([folder, operations]) => (
                <FolderGroup
                  folder={folder}
                  operations={operations as MoveOperation[]}
                  isExpanded={expandedFolders().has(folder)}
                  onToggle={() => previewStore.togglePreviewFolder(folder)}
                />
              )}
            </For>
          </div>
        </Show>
      </div>

      {/* Footer: says plainly that this is only a preview */}
      <Show when={isVisible() && plan()}>
        <div class="flex-shrink-0 p-3 border-t border-dark-700 bg-dark-850">
          <p class="mb-2 text-xs text-center text-accent-warning">
            Preview only. Nothing on your device has been moved, renamed or
            deleted: this version cannot move files yet.
          </p>
          <button
            onClick={handleCancel}
            class="w-full flex items-center justify-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-dark-200 rounded-lg transition-colors"
          >
            <XIcon size={16} />
            Close preview
          </button>
        </div>
      </Show>
    </div>
  );
};

// Empty state component
const EmptyState: Component = () => (
  <div class="flex flex-col items-center justify-center h-full text-dark-500 text-sm">
    <LayoutIcon size={48} class="mb-3 opacity-50" />
    <p class="text-center mb-2">No preview available</p>
    <p class="text-xs text-dark-600 text-center max-w-[200px]">
      Use the chat to organize your files and see a preview here
    </p>
  </div>
);

// Folder group component
interface FolderGroupProps {
  folder: string;
  operations: MoveOperation[];
  isExpanded: boolean;
  onToggle: () => void;
}

const FolderGroup: Component<FolderGroupProps> = (props) => {
  const totalSize = createMemo(() =>
    props.operations.reduce((sum, op) => sum + op.sourceFile.size, 0)
  );

  return (
    <div class="bg-dark-800 rounded-lg border border-dark-700 overflow-hidden">
      {/* Folder header */}
      <button
        onClick={props.onToggle}
        class="w-full flex items-center gap-2 p-2 hover:bg-dark-750 transition-colors"
      >
        <span class="w-4 h-4 flex items-center justify-center text-dark-400">
          <Show
            when={props.isExpanded}
            fallback={<ChevronRightIcon size={14} />}
          >
            <ChevronDownIcon size={14} />
          </Show>
        </span>
        <FolderIcon size={16} class="text-amber-400" />
        <span class="flex-1 text-left text-sm font-medium text-dark-100 truncate">
          {props.folder}
        </span>
        <span class="text-xs text-dark-500">
          {props.operations.length} files
        </span>
        <span class="text-xs text-dark-500">
          {formatFileSize(totalSize())}
        </span>
      </button>

      {/* File list */}
      <Show when={props.isExpanded}>
        <div class="border-t border-dark-700 divide-y divide-dark-700/50">
          <For each={props.operations.slice(0, 10)}>
            {(op) => <FileItem operation={op} />}
          </For>
          <Show when={props.operations.length > 10}>
            <div class="px-4 py-2 text-xs text-dark-500 text-center">
              +{props.operations.length - 10} more files
            </div>
          </Show>
        </div>
      </Show>
    </div>
  );
};

// File item component
interface FileItemProps {
  operation: MoveOperation;
}

const FileItem: Component<FileItemProps> = (props) => {
  const getSourceFolder = () => {
    const parts = props.operation.sourcePath.split('/');
    parts.pop();
    return parts.join('/') || '/';
  };

  return (
    <div class="flex items-center gap-2 px-4 py-2 text-xs">
      <FileIcon size={14} class="text-dark-500 flex-shrink-0" />
      <span class="text-dark-300 truncate flex-1" title={props.operation.sourceFile.name}>
        {props.operation.sourceFile.name}
      </span>
      <span class="text-dark-600 truncate max-w-[80px]" title={getSourceFolder()}>
        {getSourceFolder()}
      </span>
      <ArrowRightIcon size={12} class="text-dark-600 flex-shrink-0" />
      <span class="text-accent-primary truncate max-w-[80px]" title={props.operation.destinationFolder}>
        {props.operation.destinationFolder}
      </span>
    </div>
  );
};
