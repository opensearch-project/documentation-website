---
layout: default
title: Update connector
parent: Connector APIs
grand_parent: ML APIs
nav_order: 27
---

# Update Connector API
**Introduced 2.12**
{: .label .label-purple }

Use this API to update a standalone connector based on the connector ID. To update a connector created within a specific model, use the [Update Model API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/update-model/).

Before updating a standalone connector, you must undeploy all models that use the connector. For information about undeploying a model, see [Undeploy Model API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/undeploy-model/).
{: .note}

Using this API, you can update the connector fields listed in the [Request fields](#request-body-fields) section and add optional fields to your connector. You cannot delete fields from a connector using this API.

For information about user access for this API, see [Model access control considerations]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/index/#model-access-control-considerations).

## Endpoints

```json
PUT /_plugins/_ml/connectors/{connector_id}
```

## Request body fields

The following table lists the updatable fields. For more information about all connector fields, see [Create Connector API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/create-connector/#request-body-fields).

| Field | Data type   | Description                                                                                                                                                                                                                                                                                                                                                                                   |
| :---  |:------------|:----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `name` | String      | The name of the connector.                                                                                                                                                                                                                                                                                                                                                                    |
| `description` | String      | A description of the connector.                                                                                                                                                                                                                                                                                                                                                               |
| `version` | Integer     | The connector version.                                                                                                                                                                                                                                                                                                                                                                 |
| `protocol` | String      | The protocol for the connection. For AWS services, such as Amazon SageMaker and Amazon Bedrock, use `aws_sigv4`. For all other services, use `http`.                                                                                                                                                                                                                                          |
| `parameters` | JSON object | The default connector parameters, including `endpoint` and `model`. Any parameters included in this field can be overridden by parameters specified in a predict request.                                                                                                                                                                                                                     |
| `credential` | JSON object | Defines any credential variables required in order to connect to your chosen endpoint. OpenSearch uses **AES/GCM/NoPadding** symmetric encryption to encrypt your credentials. When the connection to the cluster first starts, OpenSearch creates a random 32-byte encryption key that persists in OpenSearch's system index. Therefore, you do not need to manually set the encryption key. |
| `auth_config` | JSON object | The OAuth 2.0 authentication configuration. The object in the request replaces the stored one, and changing most of its fields requires the `credential` object in the same request. To turn off OAuth 2.0 authentication, set it to `{"type": "none"}`. For more information, see [Updating the authentication configuration]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/oauth2-authentication/#updating-the-authentication-configuration). |
| `actions` | JSON array  | The operations that the connector supports. Each object defines the HTTP request that OpenSearch sends for one operation, such as `predict`. For the fields of each object, see [The actions object]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/create-connector/#the-actions-object). |
| `backend_roles` | JSON array  | A list of OpenSearch backend roles. For more information about setting up backend roles, see [Assigning backend roles to users]({{site.url}}{{site.baseurl}}/ml-commons-plugin/model-access-control#assigning-backend-roles-to-users).                                                                                                                                                        |
| `add_all_backend_roles` | Boolean | Has no effect when updating a connector. To change the connector's backend roles, specify them in `backend_roles`. |
| `client_config` | JSON object | The client configuration object, which controls connection limits, timeouts, retries, and TLS options. For more information, see [The client_config object]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/create-connector/#the-client_config-object). |
| `access_mode` | String      | Sets the access mode for the connector, either `public`, `restricted`, or `private`. If omitted, the connector keeps its current access mode. For more information about `access_mode`, see [Model groups]({{site.url}}{{site.baseurl}}/ml-commons-plugin/model-access-control#model-groups).                                                                                                                                        |
| `parameters.skip_validating_missing_parameters`  | Boolean     | When set to `true`, this option allows you to send a request using a connector without validating any missing parameters. Default is `false`.                                                                                                                                                                                                                                                                     |



## Example request

```json
PUT /_plugins/_ml/connectors/u3DEbI0BfUsSoeNTti-1
{
  "description": "The connector to public OpenAI model service for gpt-4o-mini"
}
```
{% include copy-curl.html %}

## Example response

```json
{
  "_index": ".plugins-ml-connector",
  "_id": "u3DEbI0BfUsSoeNTti-1",
  "_version": 2,
  "result": "updated",
  "forced_refresh": true,
  "_shards": {
    "total": 1,
    "successful": 1,
    "failed": 0
  },
  "_seq_no": 2,
  "_primary_term": 1
}
```