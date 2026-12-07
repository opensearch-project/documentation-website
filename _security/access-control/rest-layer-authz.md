---
layout: default
title: REST layer authorization
parent: Access control
nav_order: 85
---


# REST layer authorization

Authorization on the REST layer provides an added level of security for plugin and extension API requests by offering a mechanism for authorization checks on the REST layer. This level of security sits atop the transport layer and provides a complementary method of authorization without replacing, modifying, or in any way changing the same process on the transport layer. REST layer authorization was initially created to address the need for an authorization check for extensions, which do not communicate on the transport layer. However, the feature is also available to developers who wish to use it when creating future plugins for OpenSearch.

For users that work with REST layer authorization, the methods of assigning roles and mapping users and roles, and the general usage of plugins and extensions, remain the same---the only additional requirement being that users become familiar with a new scheme for permissions. 

Developers, on the other hand, will need to understand the ideas behind `NamedRoute` and how the new route scheme is constructed. For detailed information, see [Authorization at REST Layer for plugins](https://github.com/opensearch-project/security/blob/main/docs/REST_AUTHZ_FOR_PLUGINS.md).

The benefits of using the REST layer for authorization include the ability to authorize requests at the REST layer and filter out unauthorized requests. As a result, this decreases the processing burden on the transport layer while allowing granular control over access to APIs.

Some read operations, such as  [scroll]({{site.url}}{{site.baseurl}}/api-reference/scroll/), manage state. Therefore, it is recommended to control read and write access using the Security plugin [permissions]({{site.url}}{{site.baseurl}}/security/access-control/permissions/), instead of allowing/blocking HTTP request verbs.

You must have the Security plugin enabled to use REST layer authorization.
{: .note }


## NamedRoute

REST layer authorization provides cluster administrators with the ability to grant or revoke access to specific endpoints in a cluster. To achieve this, the route to the resource uses a unique name.

To facilitate REST layer authorization, the OpenSearch Project has introduced the idea of [`NamedRoute`](https://github.com/opensearch-project/OpenSearch/blob/main/server/src/main/java/org/opensearch/rest/NamedRoute.java) for route registration. For developers, this standard requires a new method of registering routes that uses a unique name. While transport actions typically consist of a method name, a part, and a corresponding transport action, this new implementation requires a method name, a part, and a unique name for the route. As the name suggests, it is essential that it be unique among all plugins and extensions or, in other words, not registered to any other route.

For new named routes, use a unique name that starts with `cluster:`. The Security plugin compares the route name with the caller's `cluster_permissions` and either allows or denies access to the entire endpoint. This comparison controls access to the endpoint only. The action that processes the request must still authorize access to the indexes, documents, or other resources that the request targets.

For example, the Security plugin registers `GET /_plugins/_security/whoamiprotected` with the unique name `cluster:admin/opendistro_security/whoamiprotected`. The following role grants access to the route by including its name in `cluster_permissions`:

```yml
protected_whoami_reader:
  cluster_permissions:
    - 'cluster:admin/opendistro_security/whoamiprotected'
```


## Mapping users and roles

Named routes do not change how you map users to roles. A route can register legacy action names in addition to its unique name. When a user sends a REST request, the Security plugin allows the request if any of the user's roles includes either the route's unique name or one of its legacy action names in `cluster_permissions`.

For example, a fictional plugin `abc` registers the `GET /_plugins/_abcplugin/route` route with the unique name `cluster:admin/abcplugin/route/get` and the legacy action name `cluster:admin/opensearch/abcplugin/route/get`. Each of the following roles grants access to the route:

```yml
abcplugin_read_access:
  cluster_permissions:
    - 'cluster:admin/abcplugin/route/get'

abcplugin_read_access_legacy:
  cluster_permissions:
    - 'cluster:admin/opensearch/abcplugin/route/get'
```

The following role mapping maps `user-A` to the `abcplugin_read_access` role:

```yml
abcplugin_read_access:
  users:
    - "user-A"
```

If `user-A` sends a `GET /_plugins/_abcplugin/route` request, the Security plugin allows the request. If the plugin registers `DELETE /_plugins/_abcplugin/route` with the unique name `cluster:admin/abcplugin/route/delete`, a `DELETE` request from `user-A` is denied because the role does not include that name.

