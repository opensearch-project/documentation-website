---
layout: default
title: Apache Access
parent: Supported log types
nav_order: 25
---

# Apache Access log type

The `apache_access` log type records events from Apache HTTP Server logs. The prepackaged detection rules for this log type detect messages that Apache HTTP Server writes when a worker process crashes with a segmentation fault or encounters a threading error.

This log type contains no `raw_field` or `ecs` mappings. Its prepackaged rules match keywords anywhere in a log document, so you don't need to map any fields when you create a detector for this log type.

To view the rules for this log type in OpenSearch Dashboards, open the log type's details page and select the **Detection rules** tab. For more information, see [Working with log types]({{site.url}}{{site.baseurl}}/security-analytics/sec-analytics-config/log-types/).
