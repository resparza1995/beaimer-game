import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    console.log("Incoming Score Payload:", JSON.stringify(payload, null, 2));

    const {
      player_name,
      score,
      accuracy,
      time_elapsed,
      game_mode,
      session_duration_ms,
      secure_token
    } = payload

    // --- 🛡️ ANTI-CHEAT VALIDATIONS ---

    // 1. Honeypot check
    if (secure_token !== 'beaimer_hmn_v1') {
      console.error(`[ANTI-CHEAT] Invalid secure token: ${secure_token}`);
      throw new Error('Unauthorized request source');
    }

    // 2. Basic Format Validations
    if (!player_name || player_name.length > 10) throw new Error('Invalid name length (max 10)');
    if (typeof score !== 'number' || score < 0) throw new Error('Invalid score format');
    if (typeof accuracy !== 'number' || accuracy < 0 || accuracy > 100) throw new Error('Invalid accuracy');

    // 3. Performance Analysis (Superhuman Speed)
    const durationSec = (session_duration_ms || 1) / 1000;
    const hitsPerSecond = score / durationSec;

    // Increased tolerance to 15 hits/sec for testing
    if (hitsPerSecond > 15 && score > 30) {
      console.error(`[ANTI-CHEAT] Suspicious speed: ${hitsPerSecond.toFixed(2)} hits/sec`);
      throw new Error('Anomalous performance detected (Too fast)');
    }

    // 4. "God Mode" Accuracy Check
    if (accuracy === 100 && score > 80) {
      console.error(`[ANTI-CHEAT] Suspicious 100% accuracy with high score: ${score}`);
      throw new Error('Anomalous accuracy detected');
    }

    // 5. Impossible Timing
    const msPerHit = session_duration_ms / (score || 1);
    if (score > 15 && msPerHit < 80) {
      console.error(`[ANTI-CHEAT] Impossible click interval: ${msPerHit.toFixed(2)} ms/hit`);
      throw new Error('Inconsistent timing detected');
    }

    // 6. Qualification Check (Only Top 100)
    // Lowered to 1 for easier testing
    if (score < 1) throw new Error('Score must be at least 1');

    // --- ✅ DATABASE INSERTION ---
    console.log(`Inserting score for ${player_name}: ${score} hits`);
    const { data, error } = await supabaseClient
      .from('leaderboard')
      .insert([
        {
          player_name,
          score,
          accuracy,
          time_elapsed,
          game_mode
        }
      ])
      .select()

    if (error) {
      console.error("DB Error:", error);
      throw error;
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error("Validation failed:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
