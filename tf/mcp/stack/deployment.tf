resource kubernetes_deployment_v1 deployment {
  wait_for_rollout = false

  lifecycle {
    ignore_changes = [
      spec[0].template[0].spec[0].container[0].image
    ]
  }

  metadata {
    namespace = local.namespace
    name = "mcp"
  }

  spec {
    replicas = 1

    selector {
      match_labels = {
        app = "mcp"
      }
    }

    template {
      metadata {
        namespace = local.namespace
        name = "mcp"
        labels = {
          app = "mcp"
        }
      }

      spec {
        image_pull_secrets {
          name = kubernetes_secret_v1.ghcr.metadata[0].name
        }

        # We need to host the pods in the same node as plex
        # since that's where our media is mounted
        affinity {
          pod_affinity {
            required_during_scheduling_ignored_during_execution {
              topology_key = "kubernetes.io/hostname"
              namespaces = ["plex"]

              label_selector {
                match_labels = {
                  app = "plex"
                }
              }
            }
          }
        }

        # MCP
        container {
          name = "mcp"
          image = "hello-world"

          env {
            name = "CONFIG"
            value = "/etc/mcp/config.json"
          }

          env {
            name = "MCP_AUTH_USERNAME"
            value = "jsmrcaga"
          }

          env {
            name = "MCP_AUTH_PASSWORD"
            value = var.mcp.password
          }

          port {
            container_port = 3000
          }

          resources {
            limits = {
              cpu = "500m"
              memory = "500Mi"
            }

            requests = {
              cpu = "200m"
              memory = "200Mi"
            }
          }

          volume_mount {
            name = "tasks-db-volume"
            mount_path = "/db/tasks"
          }

          volume_mount {
            name = "mcp-config"
            mount_path = "/etc/mcp"
          }
        }

        volume {
          name = "mcp-config"
          secret {
            secret_name = kubernetes_secret_v1.mcp_config.metadata[0].name

            optional = false
            items {
              key = "config"
              mode = "0644"
              path = "config.json"
            }
          }
        }

        volume {
          name = "tasks-db-volume"

          persistent_volume_claim {
            claim_name = kubernetes_persistent_volume_claim_v1.tasks_db_claim.metadata[0].name
          }
        }
      }
    }
  }
}
