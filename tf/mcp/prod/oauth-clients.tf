resource random_uuid gemini {}

resource random_password gemini {
  length = 32
	special = false
}

resource random_uuid raycast {}

resource random_password raycast {
  length = 32
  special = false
}
