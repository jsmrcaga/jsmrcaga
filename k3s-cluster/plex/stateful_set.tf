resource kubernetes_stateful_set_v1 plex {
  wait_for_rollout = false

  metadata {
    name = local.name
    namespace = local.namespace
  }

  spec {
    replicas = 1
    service_name = kubernetes_service_v1.plex.metadata[0].name

    selector {
      match_labels = {
        app = local.name
      }
    }

    # Media the whole disk
    dynamic "volume_claim_template" {
      for_each = local.volumes

      content {
        metadata {
          name = volume_claim_template.value.name
        }

        spec {
          volume_name = volume_claim_template.value.volume_name
          access_modes = ["ReadWriteOnce"]
          storage_class_name = local.main_storage_class_name

          # We give 200GB to the media and 35GB to transcoding, and 10 to DB
          resources {
            limits = {
              storage = volume_claim_template.value.capacity
            }

            requests = {
              storage = volume_claim_template.value.capacity
            }
          }
        }
      }
    }

    template {
      metadata {
        name = local.name
        labels = {
          app = local.name
        }
      }

      spec {
        # runtime_class_name = "nvidia"
        node_selector = {
          ethernet-only = "true"
        }

        volume {
          name = "gpu-volume"
          host_path {
            path = "/dev/dri"
            type = "Directory"
          }
        }

        volume {
          name = "transmission-config-seed"

          config_map {
            name = kubernetes_config_map_v1.transmission_config.metadata[0].name

            items {
              key  = "settings"
              path = "settings.json"
            }

            items {
              key  = "notify-telegram.sh"
              path = "notify-telegram.sh"
            }
          }
        }

        volume {
          name = "transmission-config"

          persistent_volume_claim {
            claim_name = kubernetes_persistent_volume_claim_v1.transmission_config.metadata[0].name
          }
        }

        init_container {
          name    = "transmission-config-init"
          image   = "busybox:1.37"
          command = ["sh", "-c", "cp /seed/settings.json /config/settings.json && cp /seed/notify-telegram.sh /config/notify-telegram.sh && chmod +x /config/notify-telegram.sh"]

          volume_mount {
            name       = "transmission-config-seed"
            mount_path = "/seed"
            read_only  = true
          }

          volume_mount {
            name       = "transmission-config"
            mount_path = "/config"
          }
        }

        container {
          name = local.name
          image = "plexinc/pms-docker:1.43.6.11212-fa660d0cd"

          env {
            name = "TZ"
            value = "Europe/Paris"
          }

          env {
            name = "PLEX_CLAIM"
            value = var.plex_claim_token
          }

          env {
            name = "ADVERTISE_IP"
            value = "http://192.168.1.18:32400/"
          }

          env {
            name  = "NVIDIA_VISIBLE_DEVICES"
            value = "all"
          }

          env {
            name  = "NVIDIA_DRIVER_CAPABILITIES"
            value = "all"
          }

          volume_mount {
            name = "gpu-volume"
            mount_path = "/dev/dri"
          }

          dynamic "volume_mount" {
            for_each = local.volumes

            content {
              name = volume_mount.value["name"]
              mount_path = volume_mount.value["container_path"]
            }
          }

          dynamic "port" {
            for_each = local.plex_ports

            content {
              container_port = port.value["port"]
              protocol = port.value["protocol"]
            }
          }
        }

        # Transmission server to allow
        # API/MCP calls - available only within the cluster
        container {
          name = "transmission"
          image = "linuxserver/transmission:4.1.5"

          port {
            container_port = 9091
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

          env {
            name = "PUID"
            value = "1000"
          }

          env {
            name = "PGID"
            value = "1000"
          }

          env {
            name = "TZ"
            value = "Europe/Paris"
          }

          env {
            name  = "HOST_WHITELIST"
            value = "transmission.plex.svc.cluster.local"
          }

          env {
            name  = "PEERPORT"
            value = tostring(local.transmission_ports.peer_port)
          }

          env_from {
            secret_ref {
              name = kubernetes_secret_v1.transmission_telegram.metadata[0].name
            }
          }

          volume_mount {
            name       = local.nas_volume_name
            mount_path = "/etc/media/movies"
            sub_path   = "movies"
          }

          volume_mount {
            name       = local.nas_volume_name
            mount_path = "/etc/media/series"
            sub_path   = "series"
          }

          volume_mount {
            name = "transmission-config"
            mount_path = "/config"
          }
        }
      }
    }
  }
}
