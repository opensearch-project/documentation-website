---
layout: default
title: Audit log storage types
parent: Audit logs
nav_order: 135
redirect_from:
  - /security-plugin/audit-logs/storage-types/
---

# Audit log storage types

Audit logs can take up quite a bit of space, so the Security plugin offers several options for storage locations.

Setting | Description
:--- | :---
`debug` | Outputs to `stdout`. Useful for testing and debugging.
`internal_opensearch` | Writes to an audit index on the current OpenSearch cluster.
`internal_opensearch_data_stream` | Writes to an audit log data stream on the current OpenSearch cluster.
`external_opensearch` | Writes to an audit index on a remote OpenSearch cluster.
`webhook` | Sends events to an arbitrary HTTP endpoint.
`log4j` | Writes the events to a Log4j logger. You can use any Log4j [appender](https://logging.apache.org/log4j/2.x/manual/appenders.html), such as SNMP, JDBC, Cassandra, and Kafka.

You configure the output location in `opensearch.yml`:

```
plugins.security.audit.type: <debug|internal_opensearch|internal_opensearch_data_stream|external_opensearch|webhook|log4j>
```

`internal_opensearch_data_stream`, `external_opensearch`, `webhook`, and `log4j` can be customized with additional configuration options. For more information, see [Internal OpenSearch data streams](#internal-opensearch-data-streams).


## Internal OpenSearch data streams

You can configure the `internal_opensearch_data_stream` type with the following parameters.


Name | Data type | Description
:--- | :--- | :---
`plugins.security.audit.config.data_stream.name` | String | The name of the audit log data stream. Default is `opensearch-security-auditlog`.

### Template settings

Name | Data type | Description
:--- | :--- | :---
`plugins.security.audit.config.data_stream.template.manage` | Boolean | When `true`, the template for the data stream is managed by OpenSearch. Default is `true`.
`plugins.security.audit.config.data_stream.template.name` | String | The name of the data stream template. Default is `opensearch-security-auditlog`.
`plugins.security.audit.config.data_stream.template.number_of_replicas` | Integer | The number of replicas for the data stream. Default is `0`.
`plugins.security.audit.config.data_stream.template.number_of_shards` | Integer | The number of shards for the data stream. Default is `1`.


## External OpenSearch

The `external_opensearch` storage type requires one or more OpenSearch endpoints with a host/IP address and port. Optionally, provide the index name and a document type.

```yml
plugins.security.audit.type: external_opensearch
plugins.security.audit.config.http_endpoints: [<endpoints>]
plugins.security.audit.config.index: <indexname>
plugins.security.audit.config.type: _doc
```

The Security plugin uses the OpenSearch REST API to send events, just like any other indexing request. For `plugins.security.audit.config.http_endpoints`, use a comma-separated list of hosts/IP addresses and the REST port (default 9200).

```
plugins.security.audit.config.http_endpoints: ['https://my-opensearch-cluster.company.com:9200', 'http://my-opensearch-cluster.company.com:9200', 'my-opensearch-cluster.company.com:9200', '192.168.178.1:9200', '192.168.178.2:9200']
```

If you use `external_opensearch` and the remote cluster also uses the Security plugin, you must supply some additional parameters for authentication. These parameters depend on which authentication type you configured for the remote cluster.


### TLS settings

Name | Data type | Description
:--- | :--- | :---
`plugins.security.audit.config.enable_ssl` | Boolean | If you enabled SSL/TLS on the receiving cluster, set to true. The Default is `false`.
`plugins.security.audit.config.verify_hostnames` |  Boolean | Whether to verify the hostname of the SSL/TLS certificate of the receiving cluster. Default is `true`.
`plugins.security.audit.config.enabled_ssl_protocols` | Array | The TLS protocols to use for the connection to the receiving cluster. Only the Java format is supported. Default is `["TLSv1.3", "TLSv1.2", "TLSv1.1"]`. In FIPS mode, the default is `["TLSv1.3", "TLSv1.2"]`.
`plugins.security.audit.config.enabled_ssl_ciphers` | Array | The TLS cipher suites to use for the connection to the receiving cluster. Only the Java format is supported. Default is the default cipher suites of the Java TLS provider: SunJSSE, or Bouncy Castle JSSE in FIPS mode.
`plugins.security.audit.config.pemtrustedcas_filepath` | String | The trusted root certificate of the external OpenSearch cluster, relative to the `config` directory.
`plugins.security.audit.config.pemtrustedcas_content` | String | Instead of specifying the path (`plugins.security.audit.config.pemtrustedcas_filepath`), you can configure the Base64-encoded certificate content directly.
`plugins.security.audit.config.enable_ssl_client_auth` | Boolean | Whether to enable SSL/TLS client authentication. If you set this to true, the audit log module sends the node's certificate along with the request. The receiving cluster can use this certificate to verify the identity of the caller.
`plugins.security.audit.config.pemcert_filepath` | String | The path to the TLS certificate to send to the external OpenSearch cluster, relative to the `config` directory.
`plugins.security.audit.config.pemcert_content` | String | Instead of specifying the path (`plugins.security.audit.config.pemcert_filepath`), you can configure the Base64-encoded certificate content directly.
`plugins.security.audit.config.pemkey_filepath` | String | The path to the private key of the TLS certificate to send to the external OpenSearch cluster, relative to the `config` directory.
`plugins.security.audit.config.pemkey_content` | String | Instead of specifying the path (`plugins.security.audit.config.pemkey_filepath`), you can configure the Base64-encoded certificate content directly.
`plugins.security.audit.config.pemkey_password` | String | The password of the private key.


### Basic authentication settings

If you enabled HTTP basic authentication on the receiving cluster, use these settings to specify the username and password:

```yml
plugins.security.audit.config.username: <username>
plugins.security.audit.config.password: <password>
```


## Webhook

Use the following keys to configure the `webhook` storage type.

Name | Data type | Description
:--- | :--- | :---
`plugins.security.audit.config.webhook.url` | String | The HTTP or HTTPS URL to send the logs to.
`plugins.security.audit.config.webhook.ssl.verify` | Boolean | If true, the TLS certificate provided by the endpoint (if any) will be verified. If set to false, no verification is performed. You can disable this check if you use self-signed certificates.
`plugins.security.audit.config.webhook.ssl.pemtrustedcas_filepath` | String | The path to the trusted certificate against which the webhook TLS certificate is validated.
`plugins.security.audit.config.webhook.ssl.pemtrustedcas_content` | String | Same as `plugins.security.audit.config.webhook.ssl.pemtrustedcas_content`, but you can configure the Base64-encoded certificate content directly.
`plugins.security.audit.config.webhook.format` | String | The format in which the audit log message is logged, can be one of `URL_PARAMETER_GET`, `URL_PARAMETER_POST`, `TEXT`, `JSON`, `SLACK`. See [Formats](#formats).
`plugins.security.audit.config.username` | String | The username for HTTP basic authentication (if the webhook endpoint requires it).
`plugins.security.audit.config.password` | String | The password for HTTP basic authentication (if the webhook endpoint requires it).


### Formats

Format | Description
:--- | :---
`URL_PARAMETER_GET` | Uses HTTP GET to send logs to the webhook URL. All logged information is appended to the URL as request parameters.
`URL_PARAMETER_POST` | Uses HTTP POST to send logs to the webhook URL. All logged information is appended to the URL as request parameters.
`TEXT` | Uses HTTP POST to send logs to the webhook URL. The request body contains the audit log message in plain text format.
`JSON` | Uses HTTP POST to send logs to the webhook URL. The request body contains the audit log message in JSON format.
`SLACK` | Uses HTTP POST to send logs to the webhook URL. The request body contains the audit log message in JSON format suitable for consumption by Slack. The default implementation returns `"text": "<AuditMessage#toText>"`.


## Log4j

The `log4j` storage type lets you specify the name of the logger and log level.

```yml
plugins.security.audit.config.log4j.logger_name: audit
plugins.security.audit.config.log4j.level: INFO
```

By default, the Security plugin uses the logger name `audit` and logs the events on `INFO` level. Audit events are stored in JSON format.

For clusters with many indexes, you can use the `plugins.security.audit.config.log4j.maximum_index_characters_per_message` setting to split log messages. This prevents the `audit_trace_indices` and `audit_trace_resolved_indices` fields from exceeding the configured maximum number of index-name characters per message and reduces log message size for your logging pipeline. Split messages include an `audit_split_message_id` UUID field that links related message fragments. The setting defaults to 2,147,483,647 (no splitting).
