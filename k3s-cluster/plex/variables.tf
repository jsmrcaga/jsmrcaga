variable plex_claim_token {
  type = string
}

variable telegram {
  type = object({
    bot_token = string
    chat_id = string
    topic_id = string
  })
}
