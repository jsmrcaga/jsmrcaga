resource kubernetes_service_v1 svc {
  metadata {
    namespace = local.namespace
    name = "mcp"
  }

  spec {
    type = "ClusterIP"

    port {
      port = 3000
      target_port = 3000
    }

    selector = {
      app = "mcp"
    }
  }
}
