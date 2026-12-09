---
layout: default
title: Breaking changes
nav_order: 5
permalink: /breaking-changes/
---

# Breaking changes

OpenSearch uses [Semantic Versioning](https://semver.org/), which means that breaking changes are only introduced between major version releases. The following sections list breaking changes introduced in OpenSearch, organized by version.

<!-- vale off -->
## 1.x
<!-- vale on -->

The following breaking changes were introduced in OpenSearch 1.x.

### Migrating to OpenSearch and limits on the number of nested JSON objects

Migrating from Elasticsearch OSS version 6.8 to OpenSearch version 1.x will fail when a cluster contains any document that includes more than 10,000 nested JSON objects across all fields. Elasticsearch version 7.0 introduced the `index.mapping.nested_objects.limit` setting to guard against out-of-memory errors and assigned the setting a default of `10000`. OpenSearch adopted this setting at its inception and enforces the limitation on nested JSON objects. However, because the setting is not present in Elasticsearch 6.8 and not recognized by this version, migration to OpenSearch 1.x can result in incompatibility issues that block shard relocation between Elasticsearch 6.8 and OpenSearch versions 1.x when the number of nested JSON objects in any document surpasses the default limit. 

Therefore, we recommend evaluating your data for these limits before attempting to migrate from Elasticsearch 6.8.


## 2.0.0

The following breaking changes were introduced in OpenSearch 2.0.0.

### Remove mapping types parameter

The `type` parameter has been removed from all OpenSearch API endpoints. Instead, indexes can be categorized by document type. For more details, see issue [#1940](https://github.com/opensearch-project/opensearch/issues/1940).

### Deprecate non-inclusive terms 

Non-inclusive terms are deprecated in version 2.x and will be permanently removed in OpenSearch 3.0.  We are using the following replacements: 

<!-- vale off -->
- "Whitelist" is now "Allow list"
- "Blacklist" is now "Deny list"
- "Master" is now "Cluster Manager"
<!-- vale on -->

<!-- vale off -->
### Add OpenSearch Notifications plugins
<!-- vale on -->

In OpenSearch 2.0, the Alerting plugin is now integrated with new plugins for Notifications. If you want to continue to use the notification action in the Alerting plugin, install the new backend plugins `notifications-core` and `notifications`. If you want to manage notifications in OpenSearch Dashboards, use the new `notificationsDashboards` plugin. For more information, see [Notifications]({{site.url}}{{site.baseurl}}/observing-your-data/notifications/index/) on the OpenSearch documentation page.

### Drop support for JDK 8

A Lucene upgrade forced OpenSearch to drop support for JDK 8. As a consequence, the Java high-level REST client no longer supports JDK 8. Restoring JDK 8 support is currently an `opensearch-java` proposal [#156](https://github.com/opensearch-project/opensearch-java/issues/156) and will require removing OpenSearch core as a dependency from the Java client (issue [#262](https://github.com/opensearch-project/opensearch-java/issues/262)).


## 2.5.0

The following breaking change was introduced in OpenSearch 2.5.0.

### Wildcard query behavior for text fields

OpenSearch 2.5 contains a bug fix that corrects the behavior of the `case_insensitive` parameter for the `wildcard` query on text fields. As a result, a wildcard query on text fields that ignored case sensitivity and erroneously returned results prior to the bug fix will not return the same results. For more information, see issue [#8711](https://github.com/opensearch-project/OpenSearch/issues/8711).

## 2.18.0

The following breaking change was introduced in OpenSearch 2.18.0.

### Default k-NN engine change

The default k-NN engine changed from NMSLIB to Faiss. If you use `space_type: "cosinesimil"` without explicitly specifying an engine, your vectors are now automatically normalized to unit length during indexing. This happens because Faiss does not natively support cosine similarity and instead uses inner product on normalized vectors. As a result, stored vector values will differ from input values, which may affect code that retrieves and compares vectors. If your vectors are already normalized, consider setting `space_type` to `innerproduct` instead of `cosinesimil` to obtain mathematically equivalent results with explicit control over normalization. For more information, see pull request [#2221](https://github.com/opensearch-project/k-NN/pull/2221).

## 2.19.0

The following breaking change was introduced in OpenSearch 2.19.0.

### Nested value support in the text embedding processor
The `text_embedding` processor no longer replaces nested values like `_ingest._value` when evaluating fields like `title_tmp:_ingest._value.title_embedding`. Instead, you must directly specify the nested key as `books.title:title_embedding` to achieve the desired output. For more information, see issue [#1243](https://github.com/opensearch-project/neural-search/issues/1243).

## 3.0.0

The following breaking changes were introduced in OpenSearch 3.0.0.

### JDK requirement

The minimum supported JDK version is JDK 21.

### Version compatibility setting

The `compatibility.override_main_response_version` setting has been removed. This functionality was deprecated in OpenSearch 1.x and is no longer supported.

For more information, see issue [#18228](https://github.com/opensearch-project/OpenSearch/issues/18228).

For alternative approaches, see [Agents and ingestion tools]({{site.url}}{{site.baseurl}}/tools/#agents-and-ingestion-tools).

### Index version

Indexes created in versions earlier than `2.x.x` (including system indexes) are not supported. These indexes must be reindexed **before upgrading**. For information about reindexing, see [Reindex data]({{site.url}}{{site.baseurl}}/im-plugin/reindex-data/).

For more information, see issue [#18717](https://github.com/opensearch-project/OpenSearch/issues/18717).

### System index access

Access to system indexes through the REST API is no longer provided. This functionality has been deprecated since OpenSearch 1.x. For more information, see issue [#7936](https://github.com/opensearch-project/OpenSearch/issues/7936).

### Document ID length limits

The document ID length limit of 512 bytes is now consistently enforced across all APIs, including the Bulk API. Previously, the Bulk API allowed document IDs longer than 512 bytes. For more information, see issue [#6595](https://github.com/opensearch-project/OpenSearch/issues/6595).

### Node role configuration

The configuration of empty node roles using environment variables has been fixed. Setting `node.roles=` using environment variables now properly configures a coordinating-only node, consistent with the `opensearch.yml` configuration. For more information, see issue [#3412](https://github.com/opensearch-project/OpenSearch/issues/3412).

### JSON processing limits

New default limits have been introduced for JSON processing (using the Jackson library) throughout OpenSearch:

- The maximum nesting depth of JSON objects and arrays is limited to 1,000 levels.
- The maximum length of JSON property names is limited to 50,000 units (bytes or chars, depending on the input source).

These limits help prevent potential memory issues and denial-of-service attacks. For more information, see issue [#11278](https://github.com/opensearch-project/OpenSearch/issues/11278).

### Nested query depth

A new `index.query.max_nested_depth` setting has been introduced with a default value of `20` and a minimum value of `1`, limiting the maximum number of nesting levels for `nested` queries. For more information, see issue [#3268](https://github.com/opensearch-project/OpenSearch/issues/3268).

### Thread pool settings

The following deprecated thread pool settings have been removed:
- `thread_pool.test.max_queue_size`
- `thread_pool.test.min_queue_size`
For more information, see issue [#2595](https://github.com/opensearch-project/OpenSearch/issues/2595).

### Index store settings

The `index.store.hybrid.mmap.extensions` setting has been removed as part of improvements to `hybridfs` file handling. For more information, see pull request [#9392](https://github.com/opensearch-project/OpenSearch/pull/9392).

### Transport NIO plugin

The `transport-nio` plugin has been removed. Netty remains the standard network framework for both node-to-node and client-to-server communication. For more information, see issue [#16887](https://github.com/opensearch-project/OpenSearch/issues/16887).

### Nodes API response format

The format of indexing buffer values in the Nodes API response has changed:

- `total_indexing_buffer_in_bytes` now displays raw bytes (for example, `53687091`).
- `total_indexing_buffer` now displays human-readable format (for example, `51.1mb`).

For more information, see pull request [#17070](https://github.com/opensearch-project/OpenSearch/pull/17070).

### PathHierarchy tokenizer

The camel case `PathHierarchy` tokenizer name has been deprecated in favor of the snake case `path_hierarchy`. For more information, see pull request [#10894](https://github.com/opensearch-project/OpenSearch/pull/10894).

### Security plugin

The Blake2b hash implementation now uses the salt parameter correctly, which will result in different (though correct) hash values compared to previous versions. For more information, see pull request [#5089](https://github.com/opensearch-project/security/pull/5089).

### k-NN plugin

The following deprecated settings have been removed from the k-NN plugin:

- `knn.plugin.enabled` setting
- `index.knn.algo_param.ef_construction` index setting
- `index.knn.algo_param.m` index setting
- `index.knn.space_type` index setting

The NMSLIB engine is now deprecated. We recommend using the Faiss or Lucene engines instead.

For more information, see pull request [#2564](https://github.com/opensearch-project/k-NN/pull/2564).

### Performance Analyzer plugin

The `performance-analyzer-rca` agent has been removed. The agent served the Performance Analyzer API on port 9600, so the metrics, batch metrics, and root cause analysis (RCA) APIs and the PerfTop dashboards are no longer available. The Performance Analyzer plugin remains installed by default and can publish its metrics using the [metrics framework]({{site.url}}{{site.baseurl}}/tuning-your-cluster/monitoring/telemetry/metrics/), which exports them using OpenTelemetry. For more information, see [Performance Analyzer]({{site.url}}{{site.baseurl}}/tuning-your-cluster/monitoring/telemetry/performance-analyzer/) and issue [#591](https://github.com/opensearch-project/performance-analyzer-rca/issues/591).

### SQL plugin

- The OpenSearch query domain-specific language (DSL) response format has been removed.
- `DELETE` statement support has been removed.
- The `plugins.sql.delete.enabled` setting has been removed.
- The legacy Spark Connector module has been deprecated. For information about connecting to Spark, see [`async-query-core`](https://github.com/opensearch-project/sql/blob/main/async-query-core/README.md).
- Deprecated OpenDistro endpoints and legacy settings with the `opendistro` prefix have been removed.
- The `plugins.sql.pagination.api` has been removed and the Scroll API has been deprecated. Pagination now defaults to Point in Time.

For more information, see issue [#3248](https://github.com/opensearch-project/sql/issues/3248).

### OpenSearch Dashboards

- Discover experience:

    - The `discover:newExperience` setting has been removed.
    - The DataGrid table feature has been removed.

    For more information, see pull request [#9511](https://github.com/opensearch-project/OpenSearch-Dashboards/pull/9511).

- Visualizations: The `dashboards-visualizations` plugin (including Gantt chart visualization) has been removed. We recommend transitioning to:

    - Vega visualization for flexible visualization needs.
    - Trace analytics for trace-related use cases.

    For more information, see issue [#430](https://github.com/opensearch-project/dashboards-visualizations/issues/430).

### Dashboards Observability plugin

The legacy notebooks feature has been removed from `dashboards-observability`. Key changes include the following:

- Legacy notebooks (previously stored in the `.opensearch-observability` index) are no longer supported.
- Only notebooks stored in the `.kibana` index (introduced in version 2.17) are supported.
- You must migrate your notebooks to the new storage system before upgrading to version 3.0.

For more information, see issue [#2350](https://github.com/opensearch-project/dashboards-observability/issues/2350).

### Searchable snapshots node role

Nodes that use searchable snapshots must have the `warm` node role. Key changes include the following:

- The `search` role no longer supports searchable snapshots.
- Nodes that handle searchable snapshot shards must be assigned the warm role.
- You must update node role configurations before upgrading to version 3.0 if your cluster uses searchable snapshots.

For more information, see pull request [#17573](https://github.com/opensearch-project/OpenSearch/pull/17573).

### Query groups

Query groups have been renamed to **workload groups**. Key changes include the following:

- The `wlm/query_group` endpoint is now the `wlm/workload_group` endpoint.
- The API responds with a `workloadGroupID` instead of a `queryGroupID`.
- All workload management cluster settings are now prepended with `wlm.workload_group`.

For more information, see pull request [#9813](https://github.com/opensearch-project/OpenSearch/pull/17901).

### ML Commons plugin

- The `CatIndexTool` is removed in favor of the `ListIndexTool`.
- The Asynchronous Batch Ingestion API (`POST /_plugins/_ml/_batch_ingestion`) is removed. For similar functionality, use [OpenSearch Data Prepper]({{site.url}}{{site.baseurl}}/data-prepper/). For more information, see pull request [#3688](https://github.com/opensearch-project/ml-commons/pull/3688).

### Romanian analysis

The `romanian` analyzer now supports Romanian in its modern Unicode form and normalizes cedilla characters to their comma-based equivalents. Because both forms are still in use, we recommend reindexing existing Romanian documents to ensure consistent analysis and search behavior.

## 3.10.0

The following breaking changes were introduced in OpenSearch 3.10.0.

### ML Commons plugin

The validation of private and internal IP addresses has been updated as follows:

- Link-local addresses (`169.254.0.0/16` and `fe80::/10`) and cloud instance metadata addresses (`fd00:ec2::/32`, `fd20:ce::254`, and `100.100.100.200`) are always refused, regardless of the `plugins.ml_commons.connector.private_ip_enabled` setting. Requests to these addresses fail with the error `Remote inference host name has restricted ip address: <host>`. Any connector using such an endpoint requires a different one.
- IPv6 unique-local addresses (`fc00::/7`) and the local-use NAT64 range (`64:ff9b:1::/48`) are private addresses. Connectors that use them require `plugins.ml_commons.connector.private_ip_enabled` to be `true` and, if `plugins.ml_commons.trusted_connector_private_endpoints_regex` is not empty, a matching expression in that list.
- The `plugins.ml_commons.connector.private_ip_enabled`, `plugins.ml_commons.trusted_connector_private_endpoints_regex`, and `plugins.ml_commons.connector.restricted_ip_patterns` settings also apply to streaming prediction requests that use the `openai/v1/chat/completions` or `gemini/v1beta/generatecontent` interface. These requests connect directly, without a JVM-wide HTTP proxy, and do not follow redirects.

For more information, see [Connector endpoint settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#connector-endpoint-settings) and pull requests [#5204](https://github.com/opensearch-project/ml-commons/pull/5204) and [#5206](https://github.com/opensearch-project/ml-commons/pull/5206).

## 3.11.0

The following breaking changes were introduced in OpenSearch 3.11.0.

### Security plugin

The Generate User Token API (`POST /_plugins/_security/api/internalusers/{username}/authtoken`) has been removed. This API regenerated the password of a service account and returned the new credentials as a Basic authentication token. To set the password of a service account, use the [Create User API]({{site.url}}{{site.baseurl}}/security/api/users/create-user/) or the [Patch Users API]({{site.url}}{{site.baseurl}}/security/api/users/patch-users/). To access OpenSearch programmatically, create a dedicated internal user or use another authentication method, such as [JSON Web Tokens]({{site.url}}{{site.baseurl}}/security/authentication-backends/jwt/).

For more information, see pull request [#6783](https://github.com/opensearch-project/security/pull/6783).

### ML Commons plugin

Connector action URLs and `google_cloud` connectors are validated as follows:

- Parameters provided in a Predict API request can no longer change the scheme, host, or port of a connector action URL. These parts of the URL must be provided by the connector's own `parameters` object. Request parameters can still provide values for placeholders in the path and query. OpenSearch rejects requests that change the scheme, host, or port and logs a warning that names the connector and the action. This restriction applies to all connector protocols and to prediction, streaming prediction, batch prediction, and connector execution requests.
- For connectors created before OpenSearch 3.10 that don't provide a scheme or host for an action URL in their `parameters` object, request parameters can still provide the scheme and host while the deprecated `plugins.ml_commons.connector.legacy_action_url_origin_enabled` setting is `true`, which is the default. OpenSearch logs a warning for each such connector. The setting will be removed in OpenSearch 4.0. To find and update these connectors, see [Connectors that store no scheme or host]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/connector-input-output/#connectors-that-store-no-scheme-or-host).
- The `token_uri` credential field of a `google_cloud` connector must match a pattern in the `plugins.ml_commons.trusted_oauth2_token_endpoints_regex` setting. The default list allows only `https://oauth2.googleapis.com/token` for Google. Previously, any HTTPS URL on the `oauth2.googleapis.com` host was accepted.
- New `google_cloud` connectors and connector updates can't define an `Authorization` header. Requests that use a `google_cloud` connector fail if an action URL doesn't use HTTPS or if the connector sets `client_config.skip_ssl_verification`.
- When `plugins.ml_commons.connector.vertexai_enabled` is `false`, model requests that use a `google_cloud` connector fail. Previously, the setting applied only to creating and updating connectors.

For more information, see [Action URL scheme, host, and port]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/connector-input-output/#action-url-scheme-host-and-port), [Google Cloud authentication]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/google-cloud/), and pull requests [#5233](https://github.com/opensearch-project/ml-commons/pull/5233) and [#5244](https://github.com/opensearch-project/ml-commons/pull/5244).
