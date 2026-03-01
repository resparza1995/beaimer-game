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
    const {
      player_name,
      score,
      accuracy,
      time_elapsed,
      session_duration_ms,
      secure_token
    } = payload

    // --- 🛡️ ANTI-CHEAT VALIDATIONS ---

    // 1. Honeypot check
    if (secure_token !== 'beaimer_hmn_v1') {
      throw new Error('Unauthorized request source');
    }

    // 2. Format Validations
    if (!player_name || player_name.length > 15) throw new Error('Invalid name');
    if (typeof score !== 'number' || score < 1) throw new Error('Invalid score');
    if (typeof accuracy !== 'number' || accuracy < 0 || accuracy > 100) throw new Error('Invalid accuracy');

    // 3. Performance Analysis (Speed/Macro check)
    const durationSec = (session_duration_ms || 1) / 1000;
    const hitsPerSecond = score / durationSec;

    // Human pros rarely exceed 8-10. 15 is a safe threshold for the best players.
    if (hitsPerSecond > 15 && score > 20) {
      throw new Error('Anomalous performance detected (Too fast)');
    }

    // 4. "God Mode" Accuracy Check
    // 100% accuracy in long sessions is physically impossible.
    if (accuracy === 100 && score > 60) {
      throw new Error('Anomalous accuracy detected');
    }

    // 5. Impossible Click Interval
    const msPerHit = session_duration_ms / (score || 1);
    if (score > 10 && msPerHit < 80) {
      throw new Error('Inconsistent timing detected');
    }

    // --- ✅ DATABASE INSERTION ---
    const { data, error } = await supabaseClient
      .from('leaderboard')
      .insert([
        {
          player_name: String(player_name),
          score: Number(score),
          accuracy: Number(accuracy),
          time_elapsed: String(time_elapsed)
        }
      ])
      .select()

    if (error) throw error;

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
