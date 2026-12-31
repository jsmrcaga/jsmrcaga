module kubeconfig {
  # source = "git@github.com:jsmrcaga/terraform-modules//kubernetes/kubeconfig?ref=v0.3.0"
  source = "../../../../terraform-modules/kubernetes/kubeconfig"

  cluster_name       = "homelab"
  ca_data            = local.kubeconfig_data.clusters[0].cluster["certificate-authority-data"]
  k8s_server_address = local.kubeconfig_data.clusters[0].cluster["server"]
  namespace          = local.namespace
}

resource github_actions_secret github_deployer_secret {
  repository      = "jsmrcaga"
  secret_name     = "KUBE_CLUSTER_B64_MCP"
  plaintext_value = base64encode(module.kubeconfig.kubeconfig)
}
