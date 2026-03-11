// ============================================================
// 像素冒险世界 - 存档系统
// 使用 localStorage 保存/读取游戏进度，支持 3 个存档槽
// ============================================================

import type { Direction } from './gameTypes';

export interface SaveData {
  playerName: string;
  playerX: number;
  playerY: number;
  playerTileX: number;
  playerTileY: number;
  playerDirection: Direction;
  npcMetStatus: Record<string, boolean>;
  playTime: number;
  savedAt: string;
  saveSlot: number;
}

const SAVE_KEY_PREFIX = 'pixelworld_save_';
const MAX_SLOTS = 3;

export function getSaveSlots(): (SaveData | null)[] {
  return Array.from({ length: MAX_SLOTS }, (_, i) => {
    try {
      const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${i}`);
      return raw ? (JSON.parse(raw) as SaveData) : null;
    } catch {
      return null;
    }
  });
}

export function saveGame(slot: number, data: Omit<SaveData, 'savedAt' | 'saveSlot'>): void {
  const saveData: SaveData = {
    ...data,
    savedAt: new Date().toLocaleString('zh-CN'),
    saveSlot: slot,
  };
  localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(saveData));
}

export function loadGame(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
    return raw ? (JSON.parse(raw) as SaveData) : null;
  } catch {
    return null;
  }
}

export function deleteSave(slot: number): void {
  localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
}

export function hasAnySave(): boolean {
  return getSaveSlots().some(s => s !== null);
}

export function getLatestSave(): SaveData | null {
  const slots = getSaveSlots().filter(Boolean) as SaveData[];
  if (slots.length === 0) return null;
  return slots.sort((a, b) => {
    const ta = new Date(a.savedAt).getTime() || 0;
    const tb = new Date(b.savedAt).getTime() || 0;
    return tb - ta;
  })[0];
}
