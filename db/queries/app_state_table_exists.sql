SELECT to_regclass('public.app_state') IS NOT NULL AS app_state_ok,
       to_regclass('public.app_blobs') IS NOT NULL AS app_blobs_ok;
