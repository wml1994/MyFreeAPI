// Migration: seed China Mobile Cloud MoMA (移动云 MoMA) model rows
// Created: 2026-12-28
//
// DOWN: reversible (deletes the seeded rows)
//
// MoMA is OpenAI-compatible at https://moma.cmecloud.cn/v1 with a Bearer
// API key. New-user free quota: 25M tokens claimed 2026-12-28, valid to
// 2027-01-27, stop-when-exhausted on, rate limit 3000 tokens/min. Only
// the 16 self-operated (移动云) models draw on the free quota; partner
// and confidential models may bill and are deliberately NOT seeded.
// Seeded below is the subset of the 16 verified present in GET /models
// on 2026-12-28 (deepseek-v4.1-flash-1017 chat also live-verified);
// the rest (qwen3.8-27b, deepseek-v4-flash-0731, deepseek-v4-pro,
// qwen3.6-27b, qwen3.6-35b-a3b, deepseek-v4-flash) had no bare id in
// /models that day — add them only after verifying exact ids.
// source='user' prevents catalog sync pruning; without a key the rows
// are unavailable and CONNECTED_PROVIDERS_ONLY hides them.

import type { Db } from '../types.js';

const SEED_MODELS = [
  { id: 'deepseek-v4.1-flash-1017', name: 'DeepSeek V4.1 Flash 1017（移动云免费额度）', rank: 85, speed: 75, context: 262144 },
  { id: 'glm-5.3', name: 'GLM-5.3（移动云免费额度）', rank: 90, speed: 60, context: 131072 },
  { id: 'glm-5.3-flash', name: 'GLM-5.3 Flash（移动云免费额度）', rank: 82, speed: 80, context: 131072 },
  { id: 'glm-5.2', name: 'GLM-5.2（移动云免费额度）', rank: 84, speed: 65, context: 131072 },
  { id: 'glm-5.1', name: 'GLM-5.1（移动云免费额度）', rank: 80, speed: 65, context: 131072 },
  { id: 'minimax-m2.5', name: 'MiniMax M2.5（移动云免费额度）', rank: 82, speed: 70, context: 131072 },
  { id: 'jiutian-236b-256k-chat', name: '九天 236B 256K（移动云免费额度）', rank: 80, speed: 45, context: 262144 },
  { id: 'jiutian-35b-256k-chat', name: '九天 35B 256K（移动云免费额度）', rank: 72, speed: 65, context: 262144 },
  { id: 'jiutian-ict-35b-256k', name: '九天 ICT 35B 256K（移动云免费额度）', rank: 72, speed: 65, context: 262144 },
  { id: 'jiutian-safe-40b', name: '九天 Safe 40B（移动云免费额度）', rank: 70, speed: 60, context: 131072 },
] as const;

export function up(db: Db): void {
  const insert = db.prepare(`
    INSERT INTO models (
      platform, model_id, display_name, intelligence_rank, speed_rank,
      size_label, context_window, enabled, supports_tools, source
    ) VALUES ('ecloud-moma', ?, ?, ?, ?, 'Large', ?, 1, 1, 'user')
    ON CONFLICT(platform, model_id, endpoint_scope) DO NOTHING
  `);
  for (const m of SEED_MODELS) {
    insert.run(m.id, m.name, m.rank, m.speed, m.context);
  }

  // Tail priority: 3000 tokens/min rate limit makes this a last resort.
  db.prepare(`
    INSERT INTO fallback_config (model_db_id, priority, enabled)
    SELECT m.id, 6000, 1
      FROM models m
     WHERE m.platform = 'ecloud-moma' AND m.source = 'user'
       AND NOT EXISTS (SELECT 1 FROM fallback_config f WHERE f.model_db_id = m.id)
  `).run();
}

export function down(db: Db): void {
  db.prepare(`
    DELETE FROM fallback_config WHERE model_db_id IN (
      SELECT id FROM models WHERE platform = 'ecloud-moma' AND source = 'user'
    )
  `).run();
  db.prepare(
    "DELETE FROM models WHERE platform = 'ecloud-moma' AND source = 'user'",
  ).run();
}
