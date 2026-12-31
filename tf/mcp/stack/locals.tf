locals {
  namespace = kubernetes_namespace_v1.namespace.metadata[0].name

  kubeconfig_data = yamldecode(
    file(pathexpand(var.kubernetes_config))
  )
}
