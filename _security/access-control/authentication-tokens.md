---
layout: default
title: Authorization tokens
parent: Access control
nav_order: 125
redirect_from:
 - /security/access-control/authorization-tokens/
 - /security-plugin/access-control/authorization-tokens/
 - /security/api/users/generate-user-token/
---

# Authorization tokens

The Security plugin supports on-behalf-of (OBO) tokens, which allow a service to act with a user's permissions.

## On-Behalf-Of authentication

The following sections describe the use, configuration, structure, and endpoint for OBO tokens.

### Usage

On-Behalf-Of tokens are a special form of JSON Web Token (JWT) used for managing authentication requests between a user's client and an extension. These tokens operate "just-in-time," meaning that a token is issued immediately before it is required for authentication. A token will have a configurable window of validity (with a maximum duration of five minutes), after which it expires and cannot be used.

An extension can use an OBO token to interact with an OpenSearch cluster, using the same privileges as the user it represents. This is why these tokens are called "on-behalf-of." Since these tokens are not restricted, they enable services to function as though they are the original user until the token expires. This implies that the feature's applicability extends beyond only extension-related uses cases, allowing for a wider range of uses.

### Configuration

OBO authentication is configured in the `config.dynamic.on_behalf_of` section of the [`config/opensearch-security/config.yml` file]({{site.url}}{{site.baseurl}}/security/configuration/configuration/). It uses two keys:

- `signing_key`: Required. The JWT is signed using HMAC SHA-512.
- `encryption_key`: Optional. When it is provided, mapped roles are stored in the encrypted `encrypted_roles` claim. When it is omitted, mapped roles are stored as plain text in the `roles` claim. Cluster administrators can choose whether to encrypt role information based on their security requirements.

Regardless of how you provide the keys, they must meet the following requirements:

- `signing_key`: At least 512 bits (64 bytes). With a shorter key, OBO tokens can be neither issued nor used until the key is replaced, and the node logs the reason.
- `encryption_key`: The roles are encrypted using AES-256-GCM with a key derived from `encryption_key` using HKDF-SHA256. Use 32 random bytes. In [FIPS mode]({{site.url}}{{site.baseurl}}/security/configuration/fips/), keys shorter than 32 bytes are rejected.

You can provide each key in one of the following ways:

- [In the OpenSearch keystore](#providing-keys-in-the-opensearch-keystore) on each node. The key is stored directly in the OpenSearch keystore and requires a single setting.
- [In a keystore file](#providing-keys-in-a-keystore-file) on each node. Use this option if your processes include Java keystore files or if the key must be generated inside a keystore and can never exist in plain text outside of it.
- [Inline in `config.yml`](#providing-keys-in-configyml) as Base64-encoded strings. The keys are stored in the security index.

When you use the OpenSearch keystore or a keystore file, don't add the keys to `config.yml`. Only enable OBO authentication as follows:

```yaml
config:
  dynamic:
    on_behalf_of:
      enabled: true # Required. Defaults to false.
```
{% include copy.html %}

#### Providing keys in the OpenSearch keystore
**Introduced 3.10**
{: .label .label-purple }

Add each key to the [OpenSearch keystore]({{site.url}}{{site.baseurl}}/security/configuration/opensearch-keystore/) on every node. The keystore setting for each key is `plugins.security.on_behalf_of.<key>.secure_file`, where `<key>` is `signing_key` or `encryption_key`. The setting value is the contents of a key file, which must contain the raw key bytes, not a Base64-encoded string. The keys must be the same on every node. A token issued by one node must be verifiable by every other node.

The following example generates both keys and adds them to the OpenSearch keystore:

```bash
openssl rand 64 > signing.key
openssl rand 32 > encryption.key
./bin/opensearch-keystore add-file \
  plugins.security.on_behalf_of.signing_key.secure_file signing.key \
  plugins.security.on_behalf_of.encryption_key.secure_file encryption.key
shred -u signing.key encryption.key
```
{% include copy.html %}

The keys are loaded once when the node starts. If a configured key cannot be loaded, for example, because the file is empty, the node does not start. To change a key, update the OpenSearch keystore and restart the node.

#### Providing keys in a keystore file
**Introduced 3.10**
{: .label .label-purple }

Add each key to a keystore file on every node. Configure the keystore location in `opensearch.yml`. Store the passwords that protect the keystore in the [OpenSearch keystore]({{site.url}}{{site.baseurl}}/security/configuration/opensearch-keystore/). The keys must be the same on every node. A token issued by one node must be verifiable by every other node.

The following settings are available for each key. Each setting name starts with `plugins.security.on_behalf_of.<key>.`, where `<key>` is `signing_key` or `encryption_key`, for example, `plugins.security.on_behalf_of.signing_key.keystore_filepath`.

Setting | Description
:--- | :---
`keystore_filepath` | The path to the keystore file. A relative path is resolved against the `config` directory. Required.
`keystore_type` | The keystore type, `PKCS12` or `BCFKS`. Optional. If not set, the type is detected from the file.
`keystore_alias` | The alias of the secret key entry in the keystore. Required.
`keystore_password` | The keystore password. Secure setting: must be stored in the OpenSearch keystore, not in `opensearch.yml`.
`keystore_keypassword` | The password of the key entry. Secure setting. Optional. If not set, `keystore_password` is used.

The keys are loaded once when the node starts. If a configured key cannot be loaded, the node does not start. To change a key, update the keystore and restart the node. The keystore must be able to hold secret keys. Use a `PKCS12` or `BCFKS` keystore. In FIPS mode, use `BCFKS`. `JKS` keystores cannot store secret keys, and `PKCS11` tokens are not supported for these keys.

The following example creates a PKCS#12 keystore containing both keys:

```bash
keytool -genseckey \
  -alias obo-signing \
  -keyalg HmacSHA512 \
  -keysize 512 \
  -storetype PKCS12 \
  -keystore config/keystore.p12 \
  -storepass <password> \
  -keypass <password>

keytool -genseckey \
  -alias obo-enc \
  -keyalg AES \
  -keysize 256 \
  -storetype PKCS12 \
  -keystore config/keystore.p12 \
  -storepass <password> \
  -keypass <password>
```
{% include copy.html %}

Reference the keystore in `opensearch.yml`:

```yaml
plugins.security.on_behalf_of.signing_key.keystore_filepath: keystore.p12
plugins.security.on_behalf_of.signing_key.keystore_alias: obo-signing
plugins.security.on_behalf_of.encryption_key.keystore_filepath: keystore.p12
plugins.security.on_behalf_of.encryption_key.keystore_alias: obo-enc
```
{% include copy.html %}

Add the keystore password to the OpenSearch keystore. Each command prompts for the value:

```bash
./bin/opensearch-keystore add plugins.security.on_behalf_of.signing_key.keystore_password
./bin/opensearch-keystore add plugins.security.on_behalf_of.encryption_key.keystore_password
```
{% include copy.html %}

#### Providing keys in config.yml

Provide the keys as Base64-encoded strings in the `config.dynamic.on_behalf_of` section:

```yaml
config:
  dynamic:
    on_behalf_of:
      enabled: true # Required. Defaults to false.
      signing_key: # Required Base64-encoded signing key.
      encryption_key: # Optional Base64-encoded encryption key.
```
{% include copy.html %}

To generate a 64-byte signing key, run the following command:

```bash
openssl rand -base64 64
```
{% include copy.html %}

To generate a 32-byte encryption key, run the following command:

```bash
openssl rand -base64 32
```
{% include copy.html %}

After you apply the configuration using the `securityadmin.sh -cd <configuration directory>` command, the keys are stored in the security system index and used by all nodes in the cluster.

#### Rolling upgrades

Starting with OpenSearch 3.10, the `encrypted_roles` claim is encrypted using AES-256-GCM. Earlier versions use AES in ECB mode. During a rolling upgrade from an earlier version, OBO tokens remain valid in both directions:

- If at least one node in the cluster runs an earlier version, upgraded nodes continue to issue tokens in the previous format so that every node can read them.
- Upgraded nodes read both formats. Tokens in the previous format are accepted for one maximum token lifetime (10 minutes) after the last node running an earlier version leaves the cluster.
- After all nodes are upgraded, new tokens use AES-256-GCM. No restart or configuration change is required.

In FIPS mode, upgraded nodes never issue tokens in the previous format because AES in ECB mode is not approved for encrypting data. Until all nodes are upgraded, nodes running an earlier version reject tokens issued by upgraded nodes. Tokens issued by nodes running an earlier version remain valid on all nodes. To avoid token rejection during the upgrade, either request OBO tokens from nodes running an earlier version or send requests containing tokens issued by upgraded nodes only to upgraded nodes.
{: .important}

Upgraded nodes identify each other using the `security.internal.obo_roles_aes_gcm` node attribute, which the Security plugin configures automatically. Do not set `node.attr.security.internal.obo_roles_aes_gcm` in `opensearch.yml`. A node with this attribute configured does not start.
{: .note}

### Token structure

The payload of an OBO token must include all standard configurations of a JWT, along with role claims. The absence of any of these claims results in a malformed token and fails to meet the required standard for authentication.

The OBO token contains the following claims:
* Issuer (`iss`): OpenSearch cluster identifier
	* It is essential that the issuer is validated as a part of security control measures. This strategy is forward-thinking, particularly in the context of potential multi-tenant scenarios, such as OpenSearch Serverless, where differing cryptographic keys could be associated with each issuer. By checking the value of issuer, each OBO token is restricted to its associated issuer.
* Issue-at (`iat`): Current time for issuing this token
	* Used as the reference of the expiration.
* Not-before (`nbf`): The earliest point at which the token can be used
	* Given that the OBO token is designed for just-in-time usage, its `nbf` should align with the issued-at time (`iat`), indicating the moment when the token was created.
* Expiry (`exp`): Expiration time
	* Each OBO token incorporates an expiration mechanism, which is verified upon its receipt. Once a token is issued, it cannot be revoked. Instead, the token is only invalidated upon its expiration. Further, the generation of OBO tokens by extensions is subject to dynamic settings. This functionality safeguards the system by preventing the issuance of future tokens under certain conditions.
	* The default configuration establishes an expiration time of 300 seconds for OBO tokens. Recognizing that different scenarios may necessitate different token durations, OpenSearch has the capability for users to personalize this expiration time. The maximum duration that can be assigned to a token is 600 seconds.
	* In reference to the OBO token's current design, token revocation isn't a current concern, given its intended just-in-time use and brief lifespan. If, however, future adjustments necessitate an extended lifespan for this token, token revocation will be added. This strategy will be adopted to improve and solidify the security measures associated with OBO token use.
* Subject (`sub`): User identifier
	* Name of the user with which this OBO token is associated.
* Audience (`aud`): The extension’s unique identifier
	* For the extension use case, the `aud` field is a reference to the specific extension that represents the target service.
	* For the REST API use case, the API parameter service enables the specifying of the target service(s) using this token. The default value is set to `self-issued`.
* Roles: Security privilege evaluation
	* When `encryption_key` is configured, the mapped roles are encrypted in the token payload:
		* Encrypted mapped roles (`encrypted_roles`), encrypted using AES-256-GCM
	* When `encryption_key` is not configured, mapped roles are stored as plain text:
		* Mapped roles (`roles`)

Newly issued OBO tokens do not include backend roles. The Security plugin handles the encryption and decryption processes. This approach ensures the protection of user information, even when traversing the trust boundary between OpenSearch and any third-party services.

### API endpoint

Use the `POST /_plugins/_security/api/obo/token` endpoint to create a short-lived, self-issued OBO token that performs actions on the user's behalf. This endpoint is available in OpenSearch 3.6 and later.

The legacy `POST /_plugins/_security/api/generateonbehalfoftoken` endpoint remains supported for compatibility but is deprecated. Use `/obo/token` for new integrations.

To access the API endpoint, the request body should contain three parameters:

* `description`: This parameter allows the user to articulate the purpose for requesting this token, providing clarity and transparency.
* `service` (optional): This parameter is directed to the audience claim of the OBO token. It offers users the opportunity to designate the target service for which they intend to use the token. Although this is an optional parameter, if not specified, the default value is set to `self-issued`.
* `durationSeconds` (optional): This parameter allows users to customize the token's expiration time according to its anticipated usage. The maximum duration is capped at 600 seconds to maintain security. If not specified, the default duration is set to 300 seconds.
The following is an example of requesting an OBO token with a lifespan of 3 minutes for the user “admin” for testing purposes:

```json
POST /_plugins/_security/api/obo/token
{ 
   "description":"Testing",
   "service":"Testing Service",
   "durationSeconds":"180"
}
```
{% include copy-curl.html security=true %}

### Additional authorization restriction 

While the conversation about the usage of OBO tokens continues, it is critical to manage certain edge cases. Even though an OBO token can act as a valid Bearer authorization header for any API access, certain limitations are needed. For instance, using an OBO token to access the API endpoint to issue another OBO token should be forbidden. Similarly, using an OBO token to access the reset password API in order to modify a user's authentication information should be disallowed. These preventive measures are necessary to uphold the system's integrity and security.

For more information, see the [related discussion](https://github.com/opensearch-project/security/issues/2891).

### Permissions

To create an OBO token, you must have the `security:obo/create` permission.

## Service accounts

Starting in OpenSearch 3.11, the Security plugin no longer issues service account tokens for experimental Extensions. The Generate User Token API (`POST /_plugins/_security/api/internalusers/{username}/authtoken`) has been removed. The change applies to token generation. Service accounts and OBO tokens are still supported.
