resource kubernetes_persistent_volume_claim_v1 tasks_db_claim {
  metadata {
    name = "tasks-db-volume-claim"
    namespace = local.namespace
  }

  spec {
    access_modes = ["ReadWriteOnce"]
    # longhorn will magically create the volume for us
    storage_class_name = "longhorn"

    resources {
      requests = {
        storage = "50Mi"
      }
    }
  }
}
