variable docker {
	type = object({
		username = string
		password = string
	})

	sensitive = true
}

variable kubernetes_config {
  type = string
}

variable cloudflare {
  type = object({
    api_token = string
    zone_id = string
    destination = string
  })
}

variable github {
  sensitive = true
  type = object({
    token = string
  })
}
