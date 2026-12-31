resource kubernetes_secret_v1 ghcr {
	metadata {
    name = "ghcr-login"
    namespace = local.namespace
  }

  type = "kubernetes.io/dockerconfigjson"

  data = {
    ".dockerconfigjson" = jsonencode({
      auths = {
        "ghcr.io" = {
          username = var.docker.username
          password = var.docker.password
          auth = base64encode("${var.docker.username}:${var.docker.password}")
        }
      }
    })
  }
}


resource kubernetes_secret_v1 mcp_config {
  metadata {
    name = "mcp-config"
    namespace = local.namespace
  }

  data = {
    "config" = jsonencode(var.config)
  }
}
