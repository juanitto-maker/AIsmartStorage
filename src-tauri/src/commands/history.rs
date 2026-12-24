// ============================================================================
// History Commands
// ============================================================================

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub id: String,
    pub batch_id: String,
    pub operation_type: String,
    pub source_path: String,
    pub destination_path: Option<String>,
    pub timestamp: String,
    pub is_undone: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct HistoryBatch {
    pub id: String,
    pub name: String,
    pub description: String,
    pub entries: Vec<HistoryEntry>,
    pub timestamp: String,
    pub is_undone: bool,
}

/// Get all history batches
#[tauri::command]
pub async fn get_history() -> Result<Vec<HistoryBatch>, String> {
    // This would query the database for history
    // For now, return an empty list
    Ok(Vec::new())
}

/// Undo a specific batch
///
/// Not built yet. It returns an error on purpose: no file operation exists, so
/// there is nothing that could be reversed. See docs/FILE-OPS-PLAN.md.
#[tauri::command]
pub async fn undo_batch(batch_id: String) -> Result<(), String> {
    Err(format!(
        "Batch {} was not undone: moving files is not built yet. Nothing on disk has changed.",
        batch_id
    ))
}
