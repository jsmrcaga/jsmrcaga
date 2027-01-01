module mcp_production {
  source = "../stack"

  docker = var.docker
  config = local.config

  mcp = {
    password = random_password.mcp_password.result
  }

  kubernetes_config = var.kubernetes_config

  host = "mcp.jocolina.com"

  cloudflare = var.cloudflare
  github     = var.github
}
