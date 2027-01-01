variable docker {
  type = object({
    username = string
    password = string
  })

  sensitive = true
}

variable config {
  type = any
}

variable kubernetes_config {
  type = string
}

variable host {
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

variable mcp {
  sensitive = true
  type = object({
    password = string
  })
}
