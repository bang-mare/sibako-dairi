SELECT data, version FROM app_state WHERE id = $1 FOR UPDATE;
