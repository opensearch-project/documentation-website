---
layout: default
title: Configuring OpenSearch Data Prepper
parent: Managing OpenSearch Data Prepper
nav_order: 5
redirect_from:
 - /clients/data-prepper/data-prepper-reference/
 - /monitoring-plugins/trace/data-prepper-reference/
---

# Configuring OpenSearch Data Prepper

You can customize your OpenSearch Data Prepper configuration by editing the `data-prepper-config.yaml` file in your Data Prepper installation. The following configuration options are independent from pipeline configuration options.

## Data Prepper configuration

Use the following options to customize your Data Prepper configuration.

Option | Required | Type | Description
:--- | :--- |:--- | :---
`ssl` | No | Boolean | Indicates whether TLS should be used for server APIs. Default is `true`.
`keyStoreFilePath` | No | String | The path to a `.jks` or `.p12` keystore file. Required if `ssl` is `true`.
`keyStorePassword` | No | String | The password for the keystore. Optional; Defaults to an empty string.
`privateKeyPassword` | No | String | The password for a private key within the keystore. Optional; Defaults to an empty string.
`serverPort` | No | Integer | The port number to use for server APIs. Default is `4900`.
`metricRegistries` | No | List | The metric registries for publishing generated metrics. Currently supports **Prometheus** and **Amazon CloudWatch**. Default is **Prometheus**.
`metricTags` | No | Map | A map of up to three key-value pairs that define common metric tags for metric registries. The `serviceName` key is reserved (default is `DataPrepper`). You can override it by setting the environment variable `DATAPREPPER_SERVICE_NAME`. If `serviceName` is included in `metricTags`, it takes precedence.
`authentication` | No | Object | The authentication configuration for the server APIs. Valid value is `http_basic`, which requires a `username` and `password`. If not defined, the server does not perform authentication.
`processorShutdownTimeout` | No | Duration | The amount of time allowed for processors to finish processing in-flight data and shut down gracefully. Default is `30s`.
`sinkShutdownTimeout` | No | Duration | The amount of time allowed for sinks to clear in‑flight data and shut down gracefully. Default is `30s`.
`peer_forwarder` | No | Object | The Peer Forwarder configuration. See [Peer Forwarder options](#peer-forwarder-options).
`circuit_breakers` | No | [circuit_breakers](#circuit-breakers) | Configures one or more circuit breakers to control incoming data.
`extensions` | No | Object | The extension plugin configurations shared by pipelines. See [Extension plugins](#extension-plugins).

### Peer Forwarder options

The following section details various configuration options for peer forwarding.

#### General options for peer forwarding

The following table lists the general configuration for peer forwarding.

Option | Required | Type | Description
:--- | :--- | :--- | :---
`port` | No | Integer | The peer forwarding server port (`0`–`65535`). Default is `4994`.
`request_timeout` | No | Integer | The Peer Forwarder HTTP server request timeout, in milliseconds. Default is `10000`.
`server_thread_count` | No | Integer | The number of threads used by the Peer Forwarder server. Default is `200`.
`client_thread_count` | No | Integer | The number of threads used by the Peer Forwarder client. Default is `200`.
`max_connection_count` | No | Integer | The maximum number of open connections for the Peer Forwarder server. Default is `500`.
`max_pending_requests` | No | Integer | The maximum number of tasks in the `ScheduledThreadPool` work queue. Default is `1024`.
`discovery_mode` | No | String | The peer discovery mode. Valid values are `local_node` (process locally), `static` (fixed list of peers), `dns` (DNS A records), or `aws_cloud_map` (AWS service registry). Default is `local_node`.
`static_endpoints` | Conditional | List | The endpoints for all Data Prepper instances. Required if `discovery_mode` is set to `static`.
`domain_name` | Conditional | String | The domain name used for DNS-based discovery (supports multiple A records). Required if `discovery_mode` is set to `dns`.
`aws_cloud_map_namespace_name` | Conditional | String | The AWS Cloud Map namespace. Required if `discovery_mode` is set to `aws_cloud_map`.
`aws_cloud_map_service_name` | Conditional | String | The AWS Cloud Map service name. Required if `discovery_mode` is set to `aws_cloud_map`.
`aws_cloud_map_query_parameters` | No | Map | The key‑value filters applied to AWS Cloud Map instance attributes.
`buffer_size` | No | Integer | The maximum number of unchecked records the buffer can hold, including written and in-flight records that haven't been saved to a checkpoint. Default is `512`.
`batch_size` | No | Integer | The maximum number of records returned in a single read operation. Default is `48`.
`aws_region` | Conditional | String | The AWS Region used with AWS Certificate Manager (ACM), Amazon Simple Storage Service (Amazon S3), or AWS Cloud Map. Required if:<br> - `use_acm_certificate_for_ssl: true`. <br> - `ssl_certificate_file` or `ssl_key_file` is an S3 path. <br> - `discovery_mode` is set to `aws_cloud_map`.
`drain_timeout` | No | Duration | The amount of time allowed for Peer Forwarder to complete processing before shutdown. Default is `10s`.

#### TLS/SSL options for Peer Forwarder

Use the following options to enable and configure TLS/SSL for Peer Forwarder, including certificate sources (files, S3, or ACM) and verification behavior.

Option | Required | Type | Description
:--- | :--- | :--- | :---
`ssl` | No | Boolean | Enables TLS/SSL. Default is `true`.
`ssl_certificate_file` | Conditionally | String | The SSL certificate chain file path or S3 path (`s3://<bucket>/<path>`). Required if `ssl: true` and `use_acm_certificate_for_ssl: false`. Default is `config/default_certificate.pem`. See the [configuration example](https://github.com/opensearch-project/data-prepper/blob/17c3e290676e6c774cb8a0d4d8eaec7ae8bd696a/data-prepper-core/src/test/resources/valid_peer_forwarder_config_with_mutual_tls.yml) in the Data Prepper repo.
`ssl_key_file` | Conditionally | String | The SSL private key file path or S3 path. Required if `ssl` is set to `true` and `use_acm_certificate_for_ssl` is set to `false`. Default is `config/default_private_key.pem`.
`ssl_insecure_disable_verification` | No | Boolean | Disables verification of the server TLS certificate chain. Default is `false`.
`ssl_fingerprint_verification_only` | No | Boolean | If `true`, verifies only the certificate fingerprint (disables chain verification). Default is `false`.
`use_acm_certificate_for_ssl` | No | Boolean | If `true`, enables TLS/SSL using a certificate and private key from ACM. Default is `false`.
`acm_certificate_arn` | Conditionally | String | The ACM certificate Amazon Resource Name (ARN). Required if `use_acm_certificate_for_ssl` is set to `true`.
`acm_private_key_password` | No | String | The password used to decrypt the ACM private key. If not provided, Data Prepper generates a random password.
`acm_certificate_timeout_millis` | No | Integer | The timeout for retrieving ACM certificates, in milliseconds. Default is `120000`.
`aws_region` | Conditionally | String | The AWS Region used with ACM, S3, or AWS Cloud Map. Required if `use_acm_certificate_for_ssl` is set to `true`, the `ssl_certificate_file` or `ssl_key_file` is an S3 path, or `discovery_mode` is set to `aws_cloud_map`.

#### Authentication options for Peer Forwarder

Use the following option to specify how Peer Forwarder authenticates requests between peers.

Option | Required | Type | Description
:--- | :--- | :--- | :---
`authentication` | No | Map | The authentication method. Valid values are `mutual_tls` (mTLS) or `unauthenticated` (no authentication). Default is `unauthenticated`.

## Circuit breakers

Data Prepper includes a circuit breaker to prevent Java heap memory exhaustion. This is useful for pipelines that use stateful processors, which retain data in JVM heap memory outside the pipeline buffer.

When a circuit breaker is open, Data Prepper rejects or delays incoming data depending on the source type and buffer configuration:

- **All sources**: Write operations to the pipeline buffer fail with a timeout. This timeout has the same effect as a full buffer for each source — for example, the `http` source returns `408 Request Timeout`. The following buffers do not reject write operations:
  - Buffers that store data outside of Data Prepper, such as the `kafka` buffer. The data is stored in Kafka and not in the JVM heap. The `kafka` buffer stops reading data from Kafka into Data Prepper until the circuit breaker closes.
  - Buffers of pipelines that receive data from another pipeline. The first pipeline has already accepted the data.
- **OpenTelemetry sources**: The `otel_trace_source`, `otel_logs_source`, `otel_metrics_source`, and `otlp` sources reject requests before reading the request body. The source returns `RESOURCE_EXHAUSTED` for gRPC requests and `429 Too Many Requests` for HTTP requests. Both responses contain a retry delay based on the source's `retry_info` setting. The source does not reject health checks. These sources do not reject requests when writing to the `kafka` buffer or another buffer that stores data outside of Data Prepper.
- **Peer Forwarder**: The Peer Forwarder server rejects forwarded batches with `429 Too Many Requests` and a `Retry-After` header. The sending node processes the rejected records locally.

The following table lists the available circuit breaker configuration blocks.

Option | Required | Type | Description
:--- | :--- |:---| :---
`heap` | No | [heap](#heap-circuit-breaker) | Enables a heap circuit breaker. Disabled by default.

### Heap circuit breaker

The `heap` circuit breaker configures Data Prepper to reject incoming data when the JVM heap reaches a specified usage threshold. The `heap` parameter supports the following values.

Option | Required | Type | Default | Description
:--- |:---|:---|:---| :---
`usage` | Yes | Bytes | None | The JVM heap usage at which to open the circuit breaker (for example, `6.5gb`). If current usage exceeds this value, the circuit breaker opens.
`close_usage` | No | Bytes | Value of `usage` | The JVM heap usage at or below which the circuit breaker closes again (for example, `5.5gb`). Must be greater than `0` and must not exceed `usage`. A value below `usage` keeps the circuit breaker open until enough memory has been freed, which prevents it from opening and closing in quick succession.
`check_interval` | No | Duration | `500ms` | The time interval between heap usage checks.
`reset` | No | Duration | `1s` | The minimum amount of time the circuit breaker remains open before heap usage checks can close it. Does not apply when the garbage collection requested on opening frees enough memory.

The following example opens the circuit breaker above 6.5 GB of heap usage and closes it again at or below 5.5 GB:

```yaml
circuit_breakers:
  heap:
    usage: 6.5gb
    close_usage: 5.5gb
```
{% include copy.html %}

#### How the heap circuit breaker opens and closes

Used heap includes garbage that the JVM has not yet collected, so heap usage can exceed `usage` even though Data Prepper is not overloaded. To distinguish between garbage and live data, the heap circuit breaker works as follows:

1. When heap usage exceeds `usage`, the breaker opens and Data Prepper requests a garbage collection. If heap usage afterward is at or below `close_usage`, the breaker closes again in the same check. Data Prepper requests this garbage collection at most once every 5 seconds. If the breaker opens again within this interval, it stays open without a garbage collection.
2. If the breaker stays open, it closes as soon as a check after the `reset` period finds heap usage at or below `close_usage`. While the breaker is open and heap usage stays above `close_usage`, Data Prepper requests another garbage collection after 5 seconds and doubles this interval after each attempt, up to 60 seconds.

With the default G1 garbage collector, a requested garbage collection is a full collection that pauses all application threads. If the JVM runs with `-XX:+DisableExplicitGC`, Data Prepper cannot request garbage collections and the breaker only closes after the JVM collects garbage on its own.
{: .note}

#### Metrics

The heap circuit breaker provides the following metrics.

Metric | Type | Description
:--- | :--- | :---
`core.circuitBreakers.heap.open` | Gauge | `1` while the circuit breaker is open, `0` while it is closed.
`core.circuitBreakers.heap.memoryUsage` | Gauge | The used JVM heap, in bytes.
`core.circuitBreakers.heap.trips` | Counter | The number of times the circuit breaker opened. Includes openings that the requested garbage collection resolved in the same check, which the `open` gauge might not show.
`core.circuitBreakers.heap.garbageCollection` | Timer | The garbage collections requested by the circuit breaker. The count shows how often the circuit breaker requested a garbage collection and the total and maximum time show how long these collections took.

## Extension plugins

Data Prepper supports user‑configurable extension plugins. Extension plugins provide a reusable configuration shared across pipeline plugins (sources, buffers, processors, or sinks).

### AWS extension plugin

The `aws` extension provides the `secrets` configuration, which integrates with [AWS Secrets Manager](https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html) to securely manage sensitive configuration values in your pipelines. The following example shows a basic configuration:

```yaml
extensions:
  aws:
    secrets:
      <YOUR_SECRET_CONFIG_ID_1>:
        secret_id: <YOUR_SECRET_ID_1>
        region: <YOUR_REGION_1>
        sts_role_arn: <YOUR_STS_ROLE_ARN_1>
        refresh_interval: <YOUR_REFRESH_INTERVAL>
        disable_refresh: false
      <YOUR_SECRET_CONFIG_ID_2>:
        # ...
```
{% include copy.html %}

### Secrets

The `secrets` configuration supports the following parameters.

Option | Required | Type | Description
:--- |:---|:---| :---
`secret_id`  | Yes | String | The AWS secret name or ARN.
`region` | No | String | The AWS Region containing the secret. Default is `us-east-1`.
`sts_role_arn` | No | String | The AWS Security Token Service (AWS STS) role to assume for Secrets Manager requests. Default is `null` (standard SDK behavior for credentials).
`refresh_interval` | No | Duration | The poll interval for refreshing secret values. Default is `PT1H`. See [Automatically refreshing secrets](#automatically-refreshing-secrets).
`disable_refresh` | No | Boolean | Disables regular polling for the latest secret values. Default is `false`. When `true`, `refresh_interval` is ignored.

#### Reference secrets

In `pipelines.yaml`, reference secret values in plugin settings using:

* Plaintext: `{% raw %}${{aws_secrets:<YOUR_SECRET_CONFIG_ID>}}{% endraw %}`
* JSON key: `{% raw %}${{aws_secrets:<YOUR_SECRET_CONFIG_ID>:<YOUR_KEY>}}{% endraw %}`

You can use the following setting types for secret substitution: string, number, long, short, integer, double, float, Boolean, or character.

The following is an example `data-prepper-config.yaml` with two secret configuration IDs (`host-secret-config` and `credential-secret-config`):

```yaml
extensions:
  aws:
    secrets:
      host-secret-config:
        secret_id: <YOUR_SECRET_ID_1>
        region: <YOUR_REGION_1>
        sts_role_arn: <YOUR_STS_ROLE_ARN_1>
        refresh_interval: <YOUR_REFRESH_INTERVAL_1>
      credential-secret-config:
        secret_id: <YOUR_SECRET_ID_2>
        region: <YOUR_REGION_2>
        sts_role_arn: <YOUR_STS_ROLE_ARN_2>
        refresh_interval: <YOUR_REFRESH_INTERVAL_2>
```
{% include copy.html %}

You can then reference these secrets in `pipelines.yaml` as follows:

```yaml
sink:
  - opensearch:
      hosts: [{% raw %}"${{aws_secrets:host-secret-config}}"{% endraw %}]
      username: {% raw %}"${{aws_secrets:credential-secret-config:username}}"{% endraw %}
      password: {% raw %}"${{aws_secrets:credential-secret-config:password}}"{% endraw %}
      index: "test-migration"
```
{% include copy.html %}

#### Automatically refreshing secrets

For each secret configuration, Data Prepper polls the latest value at a regular interval to support rotating secrets in AWS Secrets Manager. Refreshed values are used by plugins that can refresh their connections/authentication (for example, sinks). For multiple secret configurations, a jitter of up to `60s` is applied across all configurations during the initial polling.

### Google Cloud extension plugin

The `gcp` extension provides default Google Cloud credentials for Data Prepper plugins and the `secrets` configuration, which integrates with [Google Cloud Secret Manager](https://cloud.google.com/secret-manager/docs/overview) to securely manage sensitive configuration values in your pipelines. The following example shows a basic configuration:

```yaml
extensions:
  gcp:
    configurations:
      default:
        project_id: my-project
        authentication:
          adc:
    secrets:
      opensearch-credentials:
        secret_id: data-prepper
```
{% include copy.html %}

`default` is a fixed name, while each key under `secrets`, such as `opensearch-credentials`, is a secret configuration ID that you choose. Pipelines use this ID to reference the secret.

When Data Prepper runs on Google Kubernetes Engine (GKE) with Workload Identity, ADC uses the Google Cloud service account linked to the Kubernetes service account. That service account needs the `roles/secretmanager.secretAccessor` role.

#### Default Google Cloud configuration

The `configurations` setting supports a single entry named `default`. Plugins and secret configurations that don't specify their own credentials use the credentials from `default`. If `default` doesn't set `authentication`, they use [Application Default Credentials (ADC)](https://cloud.google.com/docs/authentication/application-default-credentials). The `default` entry supports the following parameters.

Option | Required | Type | Description
:--- |:---|:---| :---
`project_id` | No | String | The Google Cloud project ID. If not set and `authentication` is not `service_account_key`, the ADC project is used.
`scopes` | No | String or list | The OAuth 2.0 scopes requested for the credentials. Specify one scope as a string or multiple scopes as a list. Default is `https://www.googleapis.com/auth/cloud-platform`.
`authentication` | No | Object | The authentication method. Must set exactly one of `adc` or `service_account_key`. See [Google Cloud authentication](#google-cloud-authentication).

#### Google Cloud authentication

The `authentication` setting supports the following parameters.

Option | Required | Type | Description
:--- |:---|:---| :---
`adc` | No | Object | Uses Application Default Credentials. Takes no parameters, so specify `adc:` with no value. ADC covers the `GOOGLE_APPLICATION_CREDENTIALS` environment variable (including Workload Identity Federation and impersonated service account files), gcloud user credentials, and the metadata server (GKE Workload Identity, Compute Engine, and Cloud Run).
`service_account_key` | No | Object | Uses a service account key. Requires `client_email` and `private_key`. The optional `token_uri` must be an HTTPS URL with the host `oauth2.googleapis.com` on the default port. Default is `https://oauth2.googleapis.com/token`.

Values under `extensions.gcp.configurations` can't use `{% raw %}${{...}}{% endraw %}` secret references, so using `service_account_key` there means storing a plaintext private key in `data-prepper-config.yaml`. Use `adc` in the default configuration instead.
{: .warning}

#### Google Cloud secrets

The `secrets` configuration supports the following parameters.

Option | Required | Type | Description
:--- |:---|:---| :---
`secret_id` | Yes | String | The secret ID, or the full secret name in the format `projects/<PROJECT_ID>/secrets/<SECRET_ID>`. A secret ID is resolved against the `project_id` in this configuration's `gcp` setting, then the `project_id` in `extensions.gcp.configurations.default`, and then the ADC project.
`gcp` | No | Object | The credentials for this secret configuration. Supports the same parameters as the [default Google Cloud configuration](#default-google-cloud-configuration). If `authentication` is not set, the credentials from `extensions.gcp.configurations.default` are used, and then ADC. The `project_id` and `scopes` in this setting apply whichever credentials are used.
`refresh_interval` | No | Duration | The poll interval for refreshing secret values. Must be at least `PT1H`. Default is `PT1H`.
`disable_refresh` | No | Boolean | Disables regular polling for the latest secret values. Default is `false`. When `true`, `refresh_interval` is ignored.
`skip_validation_on_start` | No | Boolean | When `true`, Data Prepper reads the secret when it is first used instead of at startup. Default is `false`.
`retain_replaced_version` | No | Boolean | When a plugin writes a new secret value back to Secret Manager (for example, the [Jira]({{site.url}}{{site.baseurl}}/data-prepper/pipelines/configuration/sources/atlassian-jira/) and [Confluence]({{site.url}}{{site.baseurl}}/data-prepper/pipelines/configuration/sources/atlassian-confluence/) sources rotating OAuth tokens), Data Prepper adds a new secret version and destroys the version it replaced. Set this option to `true` to keep the replaced version. Google Cloud bills for every enabled or disabled version, so retained versions add to the cost. Default is `false`.

The principal used by a secret configuration needs the following permissions:

* Reading secrets: `secretmanager.versions.access`.
* Writing secrets back: `secretmanager.versions.add`. Unless `retain_replaced_version` is `true`, also `secretmanager.versions.destroy`. The `roles/secretmanager.secretVersionManager` role includes both.

Secret configurations can also be defined in the `extension` block of a pipeline configuration.

#### Referencing Google Cloud secrets

In `pipelines.yaml`, reference the latest version of a secret in plugin settings using:

* Plaintext: `{% raw %}${{gcp_secrets:<secret-config-id>}}{% endraw %}`
* JSON key: `{% raw %}${{gcp_secrets:<secret-config-id>:<key>}}{% endraw %}`

The JSON key form requires the secret to contain a JSON object. Otherwise, Data Prepper fails to start. You can use the same setting types for secret substitution as with [AWS secrets](#reference-secrets).

The following example stores the username and password for the [OpenSearch sink]({{site.url}}{{site.baseurl}}/data-prepper/pipelines/configuration/sinks/opensearch/) in the `data-prepper` secret, referenced by the `opensearch-credentials` secret configuration ID from the preceding configuration. The secret contains a JSON object:

```json
{
  "username": "ingest-pipeline",
  "password": "<password>"
}
```

The pipeline references each key of the secret:

```yaml
log-pipeline:
  source:
    http:
  sink:
    - opensearch:
        hosts: ["https://opensearch.example.com:9200"]
        username: {% raw %}"${{gcp_secrets:opensearch-credentials:username}}"{% endraw %}
        password: {% raw %}"${{gcp_secrets:opensearch-credentials:password}}"{% endraw %}
        index: application-logs
```
{% include copy.html %}

Google Cloud secrets are refreshed in the same way as [AWS secrets](#automatically-refreshing-secrets).

Data Prepper supports only one cloud secrets provider per instance. If you configure both `aws_secrets` and `gcp_secrets`, only one is used, and references to the other are passed through as literal strings.
{: .important}
