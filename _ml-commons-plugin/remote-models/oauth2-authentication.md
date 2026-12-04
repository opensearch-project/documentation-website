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

Many model providers and API gateways accept short-lived OAuth 2.0 access tokens instead of long-lived API keys. A connector with an `auth_config` object obtains these tokens from the provider's token endpoint, caches them on each node, and adds an `Authorization: Bearer <token>` header to every request it sends. You store only the client credentials in the connector, so you never supply or rotate a token manually.

You can add an `auth_config` object to connectors that use the `http` or `google_cloud` protocol. The following OAuth 2.0 flows are supported:

- **Client credentials grant**: OpenSearch authenticates as an OAuth 2.0 client using a client secret or a signed JSON Web Token (JWT). Identity providers such as Microsoft Entra ID, Okta, Keycloak, and the token services of Databricks, SAP AI Core, and Salesforce issue tokens this way.
- **JWT bearer grant**: OpenSearch signs a JWT with a private key and exchanges it for an access token, for example, for a Google Cloud service account or the Salesforce JWT bearer flow.
- **Extension grants**: Grants identified by a URI, such as the IBM Cloud API key grant used by IBM watsonx.ai.

Grants that act on behalf of a user, such as the authorization code, password, and refresh token grants, are not supported.

## How OAuth 2.0 authentication works

When a connector has an `auth_config` object of type `oauth2`, OpenSearch handles tokens as follows:

1. When you create or update the connector, OpenSearch validates the `auth_config` object. It does not request a token at this point.
1. When a node first sends a request using the connector, OpenSearch requests a token from the token endpoint and caches it in the node's memory.
1. OpenSearch adds the cached token to each request in an `Authorization: Bearer <token>` header and requests a new token shortly before the cached token expires.
1. If the model endpoint responds with a `401 Unauthorized` error, OpenSearch discards the token and sends the request once more with a new token.

For more information, see [Token caching and refresh](#token-caching-and-refresh).

## Prerequisites

Before you create a connector with an `auth_config` object, complete the following steps:

1. Make sure that every node in the cluster runs OpenSearch 3.11 or later. OpenSearch rejects requests that write an `auth_config` object while any node runs an earlier version.

1. Enable OAuth 2.0 connector authentication, which is disabled by default. To enable it, set the `plugins.ml_commons.connector.auth_enabled` cluster setting to `true`:

   ```json
   PUT /_cluster/settings
   {
     "persistent": {
       "plugins.ml_commons.connector.auth_enabled": true
     }
   }
   ```
   {% include copy-curl.html %}

   While this setting is `false`, OpenSearch rejects with a `403` error any request that writes an `auth_config` object, except an update that sets it to `{"type": "none"}`. Model requests that use a connector with an `auth_config` object of type `oauth2` fail with the same error.

1. Make sure that the token endpoint URL matches one of the patterns in the `plugins.ml_commons.trusted_oauth2_token_endpoints_regex` cluster setting. The default list contains the following patterns, which cover Microsoft Entra ID (global, US Government, and China clouds), Google, IBM Cloud, Okta, Salesforce, and the Databricks account console:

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

   Each pattern must match the whole token URL and must spell out the host using literal labels or character classes such as `[a-z0-9-]+`. OpenSearch rejects a pattern that uses a wildcard, such as `.*`, in the host position.

1. Make sure that the model endpoint matches a trusted connector endpoint and uses HTTPS. For more information, see [Adding trusted endpoints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/index/#adding-trusted-endpoints).

## Using the client credentials grant

In the client credentials grant, OpenSearch authenticates to the token endpoint as an OAuth 2.0 client using a client ID and a client secret. Store the client secret in the `credential` object and reference it from the `client_secret` field using a `${credential.<key>}` reference. OpenSearch rejects a client secret written directly in the `auth_config` object.

The following example creates a connector to an Azure OpenAI chat model that authenticates with a Microsoft Entra ID application. The default trusted connector endpoints do not include Azure OpenAI, so first append the `^https://[a-z0-9-]+\\.openai\\.azure\\.com/.*$` pattern to the `plugins.ml_commons.trusted_connector_endpoints_regex` setting in the same way as the token endpoint pattern in [Prerequisites](#prerequisites):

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

The `client_auth_method` field specifies how OpenSearch sends the client credentials to the token endpoint. Use the method that your identity provider expects:

- `client_secret_post`: Sends `client_id` and `client_secret` in the body of the token request.
- `client_secret_basic`: Sends the client ID and secret in an HTTP Basic `Authorization` header of the token request.

The action does not define an `Authorization` header: OpenSearch adds it. OpenSearch rejects a connector with an `auth_config` object of type `oauth2` that defines its own `Authorization` header.

## Authenticating the client with a private key JWT

Instead of a client secret, some identity providers, including Microsoft Entra ID, Okta, and Keycloak, accept a JWT that the client signs with its private key. With the `private_key_jwt` client authentication method, OpenSearch signs a new JWT for every token request, and the identity provider verifies it using the certificate or public key that you registered with your application. No secret is sent.

To authenticate an Entra ID application with a certificate, follow these steps:

1. Create a private key and a certificate:

   ```bash
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out key.pem
   openssl req -new -x509 -key key.pem -out cert.pem -days 365 -subj "/CN=opensearch-connector"
   ```
   {% include copy.html %}

   Upload `cert.pem` to the application under **Certificates & secrets** > **Certificates**.

1. Compute the certificate thumbprint. Entra ID identifies the certificate by the `x5t#S256` header of the JWT, which contains the Base64URL-encoded SHA-256 digest of the certificate without padding:

   ```bash
   openssl x509 -in cert.pem -outform DER | openssl dgst -sha256 -binary | openssl base64 -A | tr '+/' '-_' | tr -d '='
   ```
   {% include copy.html %}

   The hexadecimal thumbprint that the Azure portal displays is a different encoding, and OpenSearch rejects it.

1. Create the connector with the following `auth_config` and `credential` objects. The other fields are the same as in the [client credentials example](#using-the-client-credentials-grant). Provide the private key as PEM text with newlines escaped as `\n`:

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

The JWT uses the client ID as both its issuer (`iss`) and subject (`sub`) and the token URL as its audience (`aud`), so you don't specify `jwt.issuer` or `jwt.subject`. The private key must be a non-encrypted PKCS #8 key (`-----BEGIN PRIVATE KEY-----`). To convert a PKCS #1 key (`-----BEGIN RSA PRIVATE KEY-----`), use the following command:

```bash
openssl pkcs8 -topk8 -nocrypt -in key.pem -out key-pkcs8.pem
```
{% include copy.html %}

OpenSearch checks the key when you create the connector and whenever you update the `credential` object, and rejects a key in another format before storing it.

## Using the JWT bearer grant

In the JWT bearer grant, OpenSearch signs a JWT with the private key stored in the connector and exchanges the JWT itself for an access token. The `jwt.issuer` field is required, and `client_auth_method` must be `none`.

The following example connects to a Vertex AI Gemini model using a Google Cloud service account on the `http` protocol. The values come from the service account's JSON key file: `client_email` is the issuer, `private_key` goes into the `credential` object, and `token_uri` is the token URL:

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

Google expects the requested scope as a claim of the JWT, so the example sets it in `additional_claims`. This form uses the `http` protocol and does not require the `plugins.ml_commons.connector.vertexai_enabled` setting. For the `google_cloud` protocol, see [Google Cloud authentication]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/google-cloud/).

## Using extension grants

An extension grant is a grant type identified by an absolute URI. OpenSearch sends the parameters that the grant requires using the `token_request_params` object. Store secret values, such as an API key, in the `credential` object and reference them from `token_request_params`.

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

An extension grant must meet the following requirements:

- The grant URI is listed in the `plugins.ml_commons.connector.oauth2_extension_grants` cluster setting. The default list contains only `urn:ibm:params:oauth:grant-type:apikey`. To admit another grant, replace the list with one that contains both the existing and the new grant URIs.
- The `client_auth_method` is `none`.
- At least one `token_request_params` value is a `${credential.<key>}` reference.

If you remove a grant from `plugins.ml_commons.connector.oauth2_extension_grants`, connectors that use it fail on their next request. OpenSearch never admits grants that act on behalf of a user, such as the password grant.

## Request body fields

The `auth_config` object is a top-level connector field. It supports the following fields.

| Field | Data type | Required/Optional | Description |
|:---|:---|:---|:---|
| `type` | String | Required | The authentication type. Valid values are `oauth2` and `none`. Use `none` to turn off OAuth 2.0 authentication for a connector; an `auth_config` object of type `none` must not contain any other fields. |
| `token_url` | String | Required when `type` is `oauth2` | The token endpoint URL. Must use HTTPS, must not contain user information, a query string, or a fragment, and must match a pattern in `plugins.ml_commons.trusted_oauth2_token_endpoints_regex`. |
| `grant_type` | String | Optional | The grant type. Valid values are `client_credentials`, `urn:ietf:params:oauth:grant-type:jwt-bearer`, and the extension grant URIs listed in `plugins.ml_commons.connector.oauth2_extension_grants`. Default is `client_credentials`. |
| `client_auth_method` | String | Required when `type` is `oauth2` | How OpenSearch authenticates to the token endpoint. Valid values are `client_secret_basic`, `client_secret_post`, `private_key_jwt`, and `none`. The client credentials grant requires one of the first three; the JWT bearer grant and extension grants require `none`. |
| `client_id` | String | Required for the client credentials grant | The client ID. |
| `client_secret` | String | Required when `client_auth_method` is `client_secret_basic` or `client_secret_post` | A `${credential.<key>}` reference to the client secret. Not allowed with the other methods. |
| `scope` | String | Optional | The value of the `scope` parameter of the token request. |
| `audience` | String | Optional | The value of the `audience` parameter of the token request. To set the audience of a JWT, use `jwt.audience`. |
| `token_request_params` | Object | Optional | Additional parameters to send with the token request, as string key-value pairs. Values that are not `${credential.<key>}` references are stored unencrypted. Cannot set `grant_type`, `client_id`, `client_secret`, `assertion`, `scope`, `audience`, or any parameter whose name starts with `client_assertion`. |
| `token_response` | Object | Optional | The token response members that contain the token and its lifetime. See [The `token_response` object](#the-token_response-object). |
| `jwt` | Object | Required for the JWT bearer grant and for `private_key_jwt` | The JWT that OpenSearch signs. See [The `jwt` object](#the-jwt-object). Not allowed otherwise. |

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

By default, OpenSearch reads the token from the `access_token` member of the token response and its lifetime from the `expires_in` member. If your token endpoint uses other member names, specify them in the `token_response` object. Each field names a top-level member of the response; nested paths are not supported.

| Field | Data type | Required/Optional | Description |
|:---|:---|:---|:---|
| `access_token_field` | String | Optional | The member that contains the access token. Default is `access_token`. |
| `expires_in_field` | String | Optional | The member that contains the token lifetime, in seconds. Default is `expires_in`. |
| `expires_at_field` | String | Optional | The member that contains the token expiration time, in seconds since the epoch. Used when the response does not contain the `expires_in_field` member. |
| `default_ttl_seconds` | Integer | Optional | The token lifetime to use when the response states none, in seconds. Valid values are 1--3,600. Default is `300`. |

## Referencing credential values

The `auth_config` object never contains secret values. Store them in the connector's `credential` object, which OpenSearch encrypts, and reference them using `${credential.<key>}`. The following rules apply:

- A reference must be the whole field value, for example, `"client_secret": "${credential.client_secret}"`.
- Every referenced key must exist in the `credential` object.
- `client_secret` and `jwt.private_key` must be references.
- You can use references in `token_url`, `client_id`, `scope`, `audience`, `jwt.issuer`, `jwt.subject`, `jwt.audience`, and the values of `token_request_params`.
- The other fields, including `grant_type`, `client_auth_method`, `jwt.additional_claims`, and `jwt.header`, accept only literal values.
- The `auth_config` object cannot contain `${parameters.*}` placeholders because OpenSearch reads it only from the stored connector, never from a request.

The Get Connector API returns the `auth_config` object with its references and default values. It never returns the credential values.

## Token caching and refresh

OpenSearch caches tokens in the memory of each node. Connectors and models with the same `auth_config` object and the same referenced credential values share a cached token. OpenSearch handles cached tokens as follows:

- **Lifetime**: A token is valid for the lifetime stated by the token response or, if the response states none, for `token_response.default_ttl_seconds`. OpenSearch never uses a token longer than the `plugins.ml_commons.connector.oauth2_token_cache_max_seconds` setting (default `3600`).
- **Refresh**: Shortly before a token expires, OpenSearch requests a new token in the background while continuing to use the current one.
- **Unauthorized responses**: If the model endpoint responds to a request with a `401` error, OpenSearch discards the token and sends the request once more with a new token. It does not discard a token that is less than 10 seconds old. A streaming request that receives a `401` error ends with the error and is not sent again.
- **Failed token requests**: After a token request fails, requests that use the same configuration fail immediately, without a new token request, for 1 second. This interval doubles after each consecutive failure, up to 60 seconds, and resets when a token request succeeds.
- **Credential changes**: Updating a referenced credential value creates a new cache entry, so the next request obtains a token using the new value.
- **Setting changes**: Turning off `plugins.ml_commons.connector.auth_enabled` removes all cached tokens. Changing `plugins.ml_commons.trusted_oauth2_token_endpoints_regex` removes the cached tokens whose token endpoint no longer matches.

## Updating the authentication configuration

To update the `auth_config` object of a connector, undeploy the models that use the connector, send an update request, and redeploy the models. The following rules apply to updates:

- The `auth_config` object in an update request replaces the stored object. Fields that you omit are removed.
- Changing `token_url`, `grant_type`, `client_auth_method`, `client_id`, `scope`, `audience`, `token_request_params`, `jwt.issuer`, `jwt.subject`, `jwt.audience`, `jwt.additional_claims`, or the set of referenced credential keys requires the `credential` object in the same request.
- The `credential` object in an update request replaces the stored credential values, so it must contain every key that the `auth_config` object references.
- You cannot remove the `auth_config` object from a connector. To turn off OAuth 2.0 authentication, set it to `{"type": "none"}`.

To rotate a client secret, update the connector's `credential` object with the new secret:

```json
PUT /_plugins/_ml/connectors/<connector_id>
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
| `ml_oauth2_unauthorized_response_count` | The number of `401` responses that the model endpoint returned to requests carrying a cached token. |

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

For more information, see [Stats API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/stats/).

OpenSearch also logs each token request at the `INFO` level, with the token endpoint host, the response status, and the outcome, for example, `OAuth2 token request: host=login.microsoftonline.com status=200 outcome=ok latency_ms=142`. Log messages never contain tokens, credential values, or keys.

## Troubleshooting

The following table lists common errors.

| Error | Solution |
|:---|:---|
| `Connector auth_config is not enabled` (`403`) | Set `plugins.ml_commons.connector.auth_enabled` to `true`. See [Prerequisites](#prerequisites). |
| `auth_config.token_url does not match plugins.ml_commons.trusted_oauth2_token_endpoints_regex` | Add a pattern for the token endpoint. See [Prerequisites](#prerequisites). |
| `Failed to obtain OAuth2 token from <host>: <error_code> (HTTP <status>)` (`400`) | The token endpoint rejected the request with the given OAuth 2.0 error code, for example, `invalid_client` or `invalid_scope`. Check the client ID, the credential values, and the scope. OpenSearch does not return the error description that the token endpoint sends. |
| `Failed to obtain OAuth2 token from <host>: invalid_response (<reason>)` (`502`) | The token response could not be used, for example, because it does not contain the expected member. If your token endpoint uses other member names, configure the `token_response` object. |
| `Failed to obtain OAuth2 token from <host>: transport_error` (`503`) | OpenSearch could not reach the token endpoint within 10 seconds. Check the network path from the nodes to the token endpoint. |
| `the token endpoint host resolves to an address the connector address checks do not allow` | The token endpoint resolves to a private address. The connector endpoint settings apply to token requests too. See [Connector endpoint settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#connector-endpoint-settings). |
| `auth_config.jwt.private_key must reference an unencrypted PKCS#8 PEM key (-----BEGIN PRIVATE KEY-----)` | Convert the key to a non-encrypted PKCS #8 key. See [Authenticating the client with a private key JWT](#authenticating-the-client-with-a-private-key-jwt). |
| `A connector with an active auth_config must not define an Authorization header; the token is injected at request time` | Remove the `Authorization` header from the connector actions. |
| `Changing auth_config.<field> requires credential in the same update` | Include the `credential` object in the update request. |
| `Writing auth_config requires every node to run 3.11.0 or later` | Upgrade every node to OpenSearch 3.11 or later. |

## Restrictions

The following restrictions apply to connectors with an `auth_config` object of type `oauth2`:

- Only the `http` and `google_cloud` protocols support the `auth_config` object. For a `google_cloud` connector, both `plugins.ml_commons.connector.vertexai_enabled` and `plugins.ml_commons.connector.auth_enabled` must be `true`.
- Connector actions cannot define an `Authorization` header, every action URL must use HTTPS, and the connector cannot set `client_config.skip_ssl_verification`.
- Token requests use HTTPS and the JVM default truststore, connect without a proxy, do not follow redirects, and time out after 10 seconds. Token requests do not present a client certificate.
- The connector endpoint settings, such as `plugins.ml_commons.connector.private_ip_enabled`, also apply to token endpoints. In addition, OpenSearch always refuses token endpoints that resolve to a loopback address, the unspecified address, an IPv6 unique-local address, or an address of the node itself, as well as token endpoints on the node's HTTP or transport ports.
- The token response must not exceed 64 KiB. The access token must be a bearer token of at most 8,172 printable ASCII characters.

## Next steps

- For connector blueprints that use OAuth 2.0 authentication, including Azure OpenAI with Microsoft Entra ID, Databricks, IBM watsonx.ai, Salesforce, and SAP AI Core, see [OpenSearch-provided connector blueprints]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/supported-connectors/).
- For the cluster settings that control OAuth 2.0 authentication, see [Connector OAuth 2.0 settings]({{site.url}}{{site.baseurl}}/ml-commons-plugin/cluster-settings/#connector-oauth-20-settings).
- For descriptions of all connector fields, see [Create Connector API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/connector-apis/create-connector/#request-body-fields).
