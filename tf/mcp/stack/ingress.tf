resource kubernetes_ingress_v1 ingress_tls {
  metadata {
    name = "mcp-tls"
    namespace = local.namespace

    annotations = {
      "kubernetes.io/ingress.class" = "traefik"
      "traefik.ingress.kubernetes.io/router.entrypoints" = "websecure"
      "traefik.ingress.kubernetes.io/router.tls" = "true"
      "traefik.ingress.kubernetes.io/router.tls.certresolver" = "letsencrypt"
      "traefik.ingress.kubernetes.io/router.tls.domains.0.main" = var.host
    }
  }

  spec {
    rule {
      host = var.host

      http {
        path {
          path = "/"
          path_type = "Prefix"

          backend {
            service {
              name = kubernetes_service_v1.svc.metadata[0].name
              port {
                number = kubernetes_service_v1.svc.spec[0].port[0].port
              }
            }
          }
        }
      }
    }
  }
}
