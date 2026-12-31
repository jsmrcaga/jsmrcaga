resource kubernetes_persistent_volume_v1 tasks_db {
  metadata {
    name = "mcp-tasks-db"
  }

  spec {
    access_modes = ["ReadWriteOnce"]

    capacity = {
      storage = "50Mi"
    }

    storage_class_name = "longhorn"

    node_affinity {
      required {
        node_selector_term {
          match_expressions {
            key = "ethernet-only"
            operator = "In"
            values = ["true"]
          }
        }
      }
    }

    persistent_volume_source {
      local {
        path = "/etc/apps/mcp/database"
      }
    }
  }
}

resource kubernetes_persistent_volume_claim_v1 tasks_db_claim {
  metadata {
    name = "tasks-db-volume-claim"
    namespace = local.namespace
  }

  spec {
    access_modes = ["ReadWriteOnce"]
    resources {
      requests = {
        storage = kubernetes_persistent_volume_v1.tasks_db.spec[0].capacity.storage
      }
    }
    volume_name = kubernetes_persistent_volume_v1.tasks_db.metadata[0].name
  }
}
