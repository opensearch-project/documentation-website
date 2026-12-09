---
layout: default
title: OAuth 2.0 authentication
has_children: false
nav_order: 65
parent: Connectors
grand_parent: Connecting to externally hosted models
great_grand_parent: Integrating ML models
---

# OAuth 2.0 authentication
**Introduced 3.11**
{: .label .label-purple }

Many model providers and API gateways accept short-lived OAuth 2.0 access tokens, which expire much sooner than API keys. A connector containing an `auth_config` object obtains these tokens from the provider's token endpoint, caches them on each node, and adds an `Authorization: Bearer <token>` header to every request it sends. You store only the client credentials in the connector, so you never supply or rotate a token manually.

You can add an `auth_config` object to connectors that use the `http` protocol and to `google_cloud` connectors, where it replaces the token flow based on the service account key. The following OAuth 2.0 flows are supported:

- Client credentials grant: OpenSearch authenticates as an OAuth 2.0 client using a client secret or a signed JSON Web Token (JWT). Identity providers such as Microsoft Entra ID, Okta, Keycloak, and the token services of Databricks, SAP AI Core, and Salesforce issue tokens this way.
- JWT bearer grant: OpenSearch signs a JWT with a private key and exchanges it for an access token. Google Cloud service accounts and the Salesforce JWT bearer flow use this grant.
- Extension grants: OpenSearch requests a token using a grant type identified by a URI, such as the IBM Cloud API key grant used by IBM watsonx.ai.

Grants that act on behalf of a user, such as the authorization code, password, and refresh token grants, are not supported.

## Prerequisites

Before you create a connector containing an `auth_config` object, complete the following steps:

1. If you are upgrading the cluster from an earlier version to OpenSearch 3.11, complete the upgrade on every node before you create the connector.

1. Enable OAuth 2.0 connector authentication by setting the `plugins.ml_commons.connector.auth_enabled` cluster setting to `true`:

   ```json
   PUT /_cluster/settings
   {
     "persistent": {
       "plugins.ml_commons.connector.auth_enabled": true
     }
   }
   ```
   {% include copy-curl.html %}

   For a connector that uses the `google_cloud` protocol, also set the `plugins.ml_commons.connector.vertexai_enabled` setting to `true`.

1. Ensure that the token endpoint URL matches one of the patterns in the `plugins.ml_commons.trusted_oauth2_token_endpoints_regex` cluster setting. The default list contains the following patterns, which cover Microsoft Entra ID (global, US Government, and China clouds), Google, IBM Cloud, Okta, Salesforce, and the Databricks account console:

   ```json
   [
     "^https://login\\.microsoftonline\\.com/[A-Za-z0-9][A-Za-z0-9.-]*/oauth2/v2\\.0/token$",
     "^https://login\\.microsoftonline\\.us/[A-Za-z0-9][A-Za-z0-9.-]*/oauth2/v2\\.0/token$",
     "^https://login\\.partner\\.microsoftonline\\.cn/[A-Za-z0-9][A-Za-z0-9.-]*/oauth2/v2\\.0/token$",
     "^https://oauth2\\.googleapis\\.com/token$",
     "^https://iam\\.cloud\\.ibm\\.com/identity/token$",
     "^https://[a-z0-9-]+\\.okta\\.com/oauth2/([A-Za-z0-9]+/)?v1/token$",
     "^https://login\\.salesforce\\.com/services/oauth2/token$",
     "^https://[a-z0-9-]+\\.my\\.salesforce\\.com/services/oauth2/token$",
     "^https://accounts\\.cloud\\.databricks\\.com/oidc/accounts/[a-z0-9-]+/v1/token$"
   ]
   ```

   To use another token endpoint, such as a Keycloak realm or a Databricks workspace, add a pattern for it. First, retrieve the current list:

   ```json
   GET /_cluster/settings?include_defaults=true&filter_path=**.trusted_oauth2_token_endpoints_regex
   ```
   {% include copy-curl.html %}

   Then update the list by appending the new pattern:

   ```json
   PUT /_cluster/settings
   {
     "persistent": {
       "plugins.ml_commons.trusted_oauth2_token_endpoints_regex": [
         "<every pattern from the preceding response>",
         "^https://keycloak\\.example\\.com/realms/[A-Za-z0-9-]+/protocol/openid-connect/token$"
       ]
     }
   }
   ```
   {% include copy-curl.html %}

   The new list overwrites the existing one. If it contains only the new pattern, then connectors that use the other token endpoints, such as Microsoft Entra ID, can no longer obtain tokens.
   {: .warning}

   Each pattern must match the whole token URL and must spell out the host using literal labels or character classes such as `[a-z0-9-]+`. Wildcards, such as `.*`, are not allowed in the host.

   The token endpoint must be reachable from every node without a proxy and must present a certificate trusted by the JVM default truststore. Token endpoints that require a client certificate are not supported. If the token endpoint resolves to a private address, configure the [connector endpoint settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#connector-endpoint-settings), such as `plugins.ml_commons.connector.private_ip_enabled`, which also apply to token endpoints.

1. Ensure that the model endpoint matches a trusted connector endpoint and uses HTTPS. The connector can't set `client_config.skip_ssl_verification`. For more information, see [Adding trusted endpoints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/index/#adding-trusted-endpoints).

## Using the client credentials grant

In the client credentials grant, OpenSearch authenticates to the token endpoint as an OAuth 2.0 client using a client ID and a client secret. Store the client secret in the `credential` object and reference it from the `client_secret` field using a `${credential.<key>}` reference.

The default trusted connector endpoints do not include Azure OpenAI. Before you create an Azure OpenAI connector, append the `^https://[a-z0-9-]+\\.openai\\.azure\\.com/.*$` pattern to the `plugins.ml_commons.trusted_connector_endpoints_regex` setting. For more information, see [Adding trusted endpoints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/index/#adding-trusted-endpoints).

The following example creates a connector to an Azure OpenAI chat model that authenticates using a Microsoft Entra ID application:

```json
POST /_plugins/_ml/connectors/_create
{
  "name": "Azure OpenAI chat with Entra ID",
  "description": "Azure OpenAI chat completions, authenticated with an Entra ID access token",
  "version": 1,
  "protocol": "http",
  "auth_config": {
    "type": "oauth2",
    "token_url": "https://login.microsoftonline.com/<tenant_id>/oauth2/v2.0/token",
    "client_auth_method": "client_secret_post",
    "client_id": "<application_client_id>",
    "client_secret": "${credential.client_secret}",
    "scope": "https://cognitiveservices.azure.com/.default"
  },
  "parameters": {
    "endpoint": "<resource_name>.openai.azure.com",
    "deployment": "<deployment_name>",
    "api_version": "<api_version>"
  },
  "credential": {
    "client_secret": "<client_secret>"
  },
  "actions": [
    {
      "action_type": "predict",
      "method": "POST",
      "url": "https://${parameters.endpoint}/openai/deployments/${parameters.deployment}/chat/completions?api-version=${parameters.api_version}",
      "headers": {
        "Content-Type": "application/json"
      },
      "request_body": "{ \"messages\": ${parameters.messages} }"
    }
  ]
}
```
{% include copy-curl.html %}

The `client_auth_method` field specifies how OpenSearch sends the client credentials to the token endpoint. Use the method that your identity provider requires:

- `client_secret_post`: Sends the client ID and client secret in the body of the token request.
- `client_secret_basic`: Sends the client ID and client secret in an HTTP Basic `Authorization` header of the token request.
- `private_key_jwt`: Sends a JWT signed with the client's private key. For more information, see [Authenticating the client using a private key JWT](#authenticating-the-client-using-a-private-key-jwt).

The action does not define an `Authorization` header because OpenSearch adds it. Connectors containing an `auth_config` object of type `oauth2` can't define their own `Authorization` header.

### Authenticating the client using a private key JWT

Some identity providers, including Microsoft Entra ID, Okta, and Keycloak, can authenticate a client using a JWT that the client signs with its private key, so no secret is sent. When `client_auth_method` is `private_key_jwt`, OpenSearch signs a new JWT for every token request, and the identity provider verifies it using the certificate or public key that you registered with your application.

To authenticate an Entra ID application using a certificate, follow these steps:

1. Create a private key and a certificate:

   ```bash
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out key.pem
   openssl req -new -x509 -key key.pem -out cert.pem -days 365 -subj "/CN=opensearch-connector"
   ```
   {% include copy.html %}

   In the Azure portal, upload `cert.pem` to the application in **Certificates & secrets** > **Certificates**.

1. Compute the certificate thumbprint. Entra ID identifies the certificate by the `x5t#S256` header of the JWT, which contains the Base64URL-encoded SHA-256 digest of the certificate without padding:

   ```bash
   openssl x509 -in cert.pem -outform DER | openssl dgst -sha256 -binary | openssl base64 -A | tr '+/' '-_' | tr -d '='
   ```
   {% include copy.html %}

   The hexadecimal thumbprint that the Azure portal displays uses a different encoding and can't be used.

1. Create the connector using the following `auth_config` and `credential` objects. The other fields are the same as in the [client credentials example](#using-the-client-credentials-grant). Provide the private key as PEM text with newlines escaped using `\n`:

   ```json
   {
     "auth_config": {
       "type": "oauth2",
       "token_url": "https://login.microsoftonline.com/<tenant_id>/oauth2/v2.0/token",
       "client_auth_method": "private_key_jwt",
       "client_id": "<application_client_id>",
       "scope": "https://cognitiveservices.azure.com/.default",
       "jwt": {
         "signing_alg": "PS256",
         "header": {
           "x5t#S256": "<certificate_thumbprint>"
         },
         "private_key": "${credential.private_key}"
       }
     },
     "credential": {
       "private_key": "-----BEGIN PRIVATE KEY-----\n<private_key>\n-----END PRIVATE KEY-----\n"
     }
   }
   ```
   {% include copy.html %}

The JWT uses the client ID as both its issuer (`iss`) and subject (`sub`) and the token URL as its audience (`aud`), so the `jwt.issuer` and `jwt.subject` fields are not allowed. The private key must be a non-encrypted PKCS #8 key (`-----BEGIN PRIVATE KEY-----`). To convert a PKCS #1 key (`-----BEGIN RSA PRIVATE KEY-----`), use the following command:

```bash
openssl pkcs8 -topk8 -nocrypt -in key.pem -out key-pkcs8.pem
```
{% include copy.html %}

## Using the JWT bearer grant

In the JWT bearer grant, OpenSearch signs a JWT with the private key stored in the connector and exchanges the JWT itself for an access token. The `jwt.issuer` field is required, and the `client_auth_method` field must be `none`.

The following example connects to a Vertex AI Gemini model using a Google Cloud service account and the `http` protocol. The values are taken from the service account's JSON key file: `client_email` is the issuer, `private_key` is stored in the `credential` object, and `token_uri` is the token URL:

```json
POST /_plugins/_ml/connectors/_create
{
  "name": "Vertex AI Gemini",
  "description": "Vertex AI Gemini generateContent, authenticated with a service account",
  "version": 1,
  "protocol": "http",
  "auth_config": {
    "type": "oauth2",
    "token_url": "https://oauth2.googleapis.com/token",
    "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
    "client_auth_method": "none",
    "jwt": {
      "issuer": "<service_account_client_email>",
      "lifetime_seconds": 3600,
      "additional_claims": {
        "scope": "https://www.googleapis.com/auth/cloud-platform"
      },
      "private_key": "${credential.private_key}"
    }
  },
  "parameters": {
    "project_id": "<project_id>",
    "location": "us-central1",
    "model": "gemini-2.5-flash"
  },
  "credential": {
    "private_key": "-----BEGIN PRIVATE KEY-----\n<private_key>\n-----END PRIVATE KEY-----\n"
  },
  "actions": [
    {
      "action_type": "predict",
      "method": "POST",
      "url": "https://${parameters.location}-aiplatform.googleapis.com/v1/projects/${parameters.project_id}/locations/${parameters.location}/publishers/google/models/${parameters.model}:generateContent",
      "headers": {
        "Content-Type": "application/json"
      },
      "request_body": "{\"contents\":[{\"role\":\"user\",\"parts\":[{\"text\":\"${parameters.prompt}\"}]}]}"
    }
  ]
}
```
{% include copy-curl.html %}

Google requires the requested scope as a claim of the JWT, so the example sets it in `additional_claims`. This connector uses the `http` protocol and does not require the `plugins.ml_commons.connector.vertexai_enabled` setting. For the `google_cloud` protocol, see [Google Cloud authentication]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/google-cloud/).

## Using extension grants

An extension grant is a grant type identified by an absolute URI. Specify the parameters that the grant requires in the `token_request_params` object. Store secret values, such as an API key, in the `credential` object and reference them from `token_request_params`.

The following `auth_config` object exchanges an IBM Cloud API key for an IBM Cloud Identity and Access Management (IAM) token, which IBM watsonx.ai accepts:

```json
{
  "auth_config": {
    "type": "oauth2",
    "token_url": "https://iam.cloud.ibm.com/identity/token",
    "grant_type": "urn:ibm:params:oauth:grant-type:apikey",
    "client_auth_method": "none",
    "token_request_params": {
      "apikey": "${credential.apikey}"
    }
  },
  "credential": {
    "apikey": "<ibm_cloud_api_key>"
  }
}
```
{% include copy.html %}

An extension grant must meet the following requirements:

- The grant URI is listed in the `plugins.ml_commons.connector.oauth2_extension_grants` cluster setting. The default list contains only `urn:ibm:params:oauth:grant-type:apikey`. To allow another grant, replace the list with one that contains both the existing and the new grant URIs.
- The `client_auth_method` field is `none`.
- At least one `token_request_params` value is a `${credential.<key>}` reference.

If you remove a grant from `plugins.ml_commons.connector.oauth2_extension_grants`, connectors that use it fail on their next request. You can't add grants that act on behalf of a user, such as the password grant, to this setting.

## Testing the connector

Creating or updating a connector does not request a token, so a successful request does not confirm that the client credentials are correct. To test the connector, register and deploy a model that uses it, and then send a Predict API request. OpenSearch requests the first token when the connector first sends a request to the model. For more information, see [Register an externally hosted model]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/index/#step-2-register-an-externally-hosted-model).

To view the result of each token request, use the [token request statistics and logs](#monitoring-token-requests).

## Request body fields

The `auth_config` object is a top-level connector field. It supports the following fields.

| Field | Data type | Required/Optional | Description |
|:---|:---|:---|:---|
| `type` | String | Required | The authentication type. Valid values are `oauth2` and `none`. Use `none` to turn off OAuth 2.0 authentication for a connector. An `auth_config` object of type `none` must not contain any other fields. |
| `token_url` | String | Required when `type` is `oauth2` | The token endpoint URL. Must use HTTPS, must not contain user information, a query string, or a fragment, and must match a pattern in `plugins.ml_commons.trusted_oauth2_token_endpoints_regex`. |
| `grant_type` | String | Optional | The grant type. Valid values are `client_credentials`, `urn:ietf:params:oauth:grant-type:jwt-bearer`, and the extension grant URIs listed in `plugins.ml_commons.connector.oauth2_extension_grants`. Default is `client_credentials`. |
| `client_auth_method` | String | Required when `type` is `oauth2` | The method that OpenSearch uses to authenticate to the token endpoint. Valid values are `client_secret_basic`, `client_secret_post`, `private_key_jwt`, and `none`. The client credentials grant requires `client_secret_basic`, `client_secret_post`, or `private_key_jwt`. The JWT bearer grant and extension grants require `none`. |
| `client_id` | String | Required for the client credentials grant | The client ID. |
| `client_secret` | String | Required when `client_auth_method` is `client_secret_basic` or `client_secret_post` | A `${credential.<key>}` reference to the client secret. Not allowed with the other methods. |
| `scope` | String | Optional | The value of the `scope` parameter of the token request. |
| `audience` | String | Optional | The value of the `audience` parameter of the token request. To set the audience of a JWT, use `jwt.audience`. |
| `token_request_params` | Object | Optional | Additional parameters to send with the token request, as string key-value pairs. Values that are not `${credential.<key>}` references are stored unencrypted. Cannot set `grant_type`, `client_id`, `client_secret`, `assertion`, `scope`, `audience`, or any parameter name that starts with `client_assertion`. |
| `token_response` | Object | Optional | The token response members that contain the token and its lifetime. For more information, see [The `token_response` object](#the-token_response-object). |
| `jwt` | Object | Required for the JWT bearer grant and for `private_key_jwt` | The JWT that OpenSearch signs. Not allowed with other grants or client authentication methods. For more information, see [The `jwt` object](#the-jwt-object). |

### The `jwt` object

The `jwt` object supports the following fields.

| Field | Data type | Required/Optional | Description |
|:---|:---|:---|:---|
| `private_key` | String | Required | A `${credential.<key>}` reference to the signing key. The key must be a non-encrypted PKCS #8 key in PEM format: an RSA key of at least 2,048 bits for `RS256` and `PS256` or an EC key on the P-256 curve for `ES256`. |
| `issuer` | String | Required for the JWT bearer grant | The `iss` claim. Not allowed with `private_key_jwt`, which uses the client ID. |
| `subject` | String | Optional | The `sub` claim. Not allowed with `private_key_jwt`, which uses the client ID. |
| `audience` | String | Optional | The `aud` claim. Default is the token URL. |
| `signing_alg` | String | Optional | The signing algorithm. Valid values are `RS256`, `PS256`, and `ES256`. Default is `RS256`. |
| `lifetime_seconds` | Integer | Optional | The JWT lifetime, in seconds. Valid values are 1--3,600. Default is `60`. |
| `additional_claims` | Object | Optional | Additional claims, as string key-value pairs. Cannot set `iss`, `sub`, `aud`, `exp`, `iat`, or `jti`. |
| `header` | Object | Optional | Additional JWT header members. Valid members are `kid`, `x5t`, and `x5t#S256`. Specify `x5t` and `x5t#S256` as the Base64URL-encoded SHA-1 and SHA-256 certificate thumbprints without padding. |

OpenSearch sets the `iat` and `exp` claims and a random `jti` claim in every JWT it signs.

### The `token_response` object

By default, OpenSearch reads the token from the `access_token` member of the token response and its lifetime from the `expires_in` member. If your token endpoint uses other member names, specify them in the `token_response` object. Each field names a top-level member of the response. Nested paths are not supported.

The token response can be at most 64 KiB. The access token must be a bearer token of at most 8,172 characters and can contain only printable ASCII characters other than spaces.

The `token_response` object supports the following fields.

| Field | Data type | Required/Optional | Description |
|:---|:---|:---|:---|
| `access_token_field` | String | Optional | The member that contains the access token. Default is `access_token`. |
| `expires_in_field` | String | Optional | The member that contains the token lifetime, in seconds. Default is `expires_in`. |
| `expires_at_field` | String | Optional | The member that contains the token expiration time, in seconds since the epoch. Used when the response does not contain the `expires_in_field` member. |
| `default_ttl_seconds` | Integer | Optional | The token lifetime to use when the response does not specify a lifetime, in seconds. Valid values are 1--3,600. Default is `300`. |

## Referencing credential values

The `auth_config` object never contains secret values. Store them in the connector's `credential` object, which OpenSearch encrypts, and reference them using `${credential.<key>}`. The following rules apply:

- A reference must be the whole field value, for example, `"client_secret": "${credential.client_secret}"`.
- Every referenced key must exist in the `credential` object.
- The `client_secret` and `jwt.private_key` fields must be references.
- You can use references in `token_url`, `client_id`, `scope`, `audience`, `jwt.issuer`, `jwt.subject`, `jwt.audience`, and the values of `token_request_params`.
- The other fields, including `grant_type`, `client_auth_method`, `jwt.additional_claims`, and `jwt.header`, accept only literal values.
- The `auth_config` object cannot contain `${parameters.*}` placeholders because OpenSearch reads it only from the stored connector, never from a request.

The Get Connector API returns the `auth_config` object with its references and default values. It never returns the credential values.

## Updating the authentication configuration

To update the `auth_config` or `credential` object of a standalone connector, undeploy the models that use the connector, send an [Update Connector API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/update-connector/) request, and redeploy the models. For a connector defined inside a model, update it using the Update Model API, as described in [Updating connector credentials]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/connectors/#updating-connector-credentials). The following rules apply to updates:

- The `auth_config` object in an update request replaces the stored object. Fields that you omit are removed.
- Changing `token_url`, `grant_type`, `client_auth_method`, `client_id`, `scope`, `audience`, `token_request_params`, `jwt.issuer`, `jwt.subject`, `jwt.audience`, `jwt.additional_claims`, or the set of referenced credential keys requires the `credential` object in the same request.
- The `credential` object in an update request replaces the stored credential values, so it must contain every key that the `auth_config` object references.
- You cannot remove the `auth_config` object from a connector. To turn off OAuth 2.0 authentication, set it to `{"type": "none"}`. You can do this even while the `plugins.ml_commons.connector.auth_enabled` setting is `false`.

To rotate a client secret, update the connector's `credential` object with the new secret:

```json
PUT /_plugins/_ml/connectors/{connector_id}
{
  "credential": {
    "client_secret": "<new_client_secret>"
  }
}
```
{% include copy-curl.html %}

After you redeploy the model, OpenSearch obtains a new token using the new secret on the next request.

## Monitoring token requests

The ML Stats API reports the following node-level statistics for OAuth 2.0 authentication.

| Statistic | Description |
|:---|:---|
| `ml_oauth2_token_request_count` | The number of token requests that the node sent, including background refreshes. |
| `ml_oauth2_token_failure_count` | The number of token requests that failed. |
| `ml_oauth2_token_cache_hit_count` | The number of requests that used a cached token. |
| `ml_oauth2_unauthorized_response_count` | The number of `401` responses that the model endpoint returned to requests that contained a cached token. |

For example, the following request returns the token request count of each node:

```json
GET /_plugins/_ml/stats/ml_oauth2_token_request_count
```
{% include copy-curl.html %}

The response contains the statistic for each node:

```json
{
  "nodes": {
    "6b3k1w1cQSW5YcjSjCmalw": {
      "ml_oauth2_token_request_count": 12,
      "algorithms": {},
      "models": {}
    }
  }
}
```

For more information, see [ML Stats API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/stats/).

OpenSearch also logs each token request at the `INFO` level, including the token endpoint host, the response status, and the outcome, for example, `OAuth2 token request: host=login.microsoftonline.com status=200 outcome=ok latency_ms=142`. Log messages never contain tokens, credential values, or keys.

## Next steps

- For connector blueprints that use OAuth 2.0 authentication, including Azure OpenAI with Microsoft Entra ID, Databricks, IBM watsonx.ai, Salesforce, and SAP AI Core, see [OpenSearch-provided connector blueprints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/supported-connectors/).
- For the cluster settings that control OAuth 2.0 authentication, see [Connector OAuth 2.0 settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#connector-oauth-20-settings).
- For descriptions of all connector fields, see [Create Connector API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/create-connector/#request-body-fields).
