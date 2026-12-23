---
layout: default
title: lookup
parent: Commands
grand_parent: PPL
nav_order: 27
---

<!-- vale off -->

# lookup command

<!-- vale on -->

The `lookup` command adds fields from another index, the _lookup index_, to the search results, which are the rows returned by the preceding commands in the query. The lookup index can be any OpenSearch index and serves the same purpose as a dimension table in a data warehouse. Use the `lookup` command to add reference data, such as region names, departments, or product categories, to search results.

The `lookup` command functions similarly to a left join: it returns every row in the search results and adds fields from the matching row in the lookup index. The following diagram shows how the `lookup` command adds the `department` field from the lookup index to each search result.

![For each search result, the lookup command finds the lookup index row with the same employee ID and adds its department field, with null for the row that has no match]({{site.url}}{{site.baseurl}}/images/ppl/lookup-command.svg)

To use a join type other than a left join, match rows using conditions other than equality, or filter the lookup data before matching, use the [`join`]({{site.url}}{{site.baseurl}}/sql-and-ppl/ppl/commands/join/) command.

## Syntax

The `lookup` command has the following syntax:

```sql
lookup <lookupIndex> <lookupMappingFields> [(replace | append | output) <inputFields>]
```

Keywords such as `lookup`, `as`, and `replace` are case insensitive.

The following table shows example commands that specify the fields used to find the matching row.

| Command | Description |
| --- | --- |
| `lookup employee_lookup_table name` | Finds the row in the lookup index that has the same `name` as the search result. |
| `lookup employee_lookup_table uid as id` | Finds the row in the lookup index in which `uid` equals `id` in the search result. |
| `lookup employee_lookup_table uid as id, name` | Finds the row in the lookup index in which `uid` equals `id` and the `name` field is the same as in the search result. |

If the lookup index contains more than one matching row for a search result, the `lookup` command returns one row for each matching row. For an example, see [Example 5](#example-5-finding-multiple-matching-rows).

The following table shows example commands that specify the fields to copy from the matching row.

| Command | Description |
| --- | --- |
| `lookup employee_lookup_table uid as id` | Copies all fields except `uid`. |
| `lookup employee_lookup_table uid as id replace occupation` | Copies only the `occupation` field. |
| `lookup employee_lookup_table uid as id replace occupation as job_title` | Copies the `occupation` field into a `job_title` field. |

## Parameters

The `lookup` command supports the following parameters.

| Parameter | Required/Optional | Description |
| --- | --- | --- |
| `<lookupIndex>` | Required | The index from which to copy fields. |
| `<lookupMappingFields>` | Required | The fields used to find the matching row, specified as one field or a comma-separated list of fields in the format `<lookupMappingField> [as <sourceMappingField>]`. The `<lookupMappingField>` is in the lookup index, and the `<sourceMappingField>` is in the search results. If you omit `as <sourceMappingField>`, the search results must contain a field with the same name as `<lookupMappingField>`. If you specify multiple fields, the values of all of the fields must be equal. Values are compared exactly: `keyword` values are compared case sensitively, and a `null` value is never equal to another value, even `null`. |
| `replace`, `append`, or `output` | Optional | Specifies whether to overwrite existing values in the output field. Required if you specify `<inputFields>`. If you omit `<inputFields>`, `replace` is used. See [Copying values into existing fields](#copying-values-into-existing-fields). |
| `<inputFields>` | Optional | The fields to copy from the matching row, specified as one field or a comma-separated list of fields in the format `<inputField> [as <outputField>]`. The `<inputField>` is in the lookup index, and the `<outputField>` is the field in the search results into which the value is copied. If you omit `as <outputField>`, the value is copied into a field with the same name as `<inputField>`. If you omit `<inputFields>`, all fields except the fields used for matching are copied. |

## Copying values into existing fields

The `replace`, `append`, and `output` keywords determine whether the `lookup` command overwrites existing values in the output field. The following table compares the strategies.

| Keyword | If the output field has a value | If the output field is `null` or missing |
| --- | --- | --- |
| `replace` (default) | Overwrites the value with the value from the lookup index, or with `null` if the row has no match. | Sets the value from the lookup index. |
| `output` (a synonym for `replace`)| Same as `replace`. | Same as `replace`. |
| `append` | Does not change the value. | Sets the value from the lookup index. |

If the output field does not exist in the search results, it is added.

If you omit `<inputFields>`, the `lookup` command copies all fields using the `replace` strategy. Any field that has the same name in both indexes is overwritten, and in rows without a match its value is set to `null`. To preserve existing values, specify the fields to copy and use the `append` strategy. For an example, see [Example 3](#example-3-copying-all-fields).
{: .warning}

## Examples

The following examples use the `employee_source_table` as the source index and the `employee_lookup_table` as the lookup index.

The `employee_source_table` contains the following documents.

<!-- vale off -->

| id | name | occupation |
| --- | --- | --- |
| 1000 | Jake | Engineer |
| 1001 | Maria | Designer |
| 1002 | John | Analyst |
| 1003 | David | null |

<!-- vale on -->

The `employee_lookup_table` contains the following documents. It has no row for Maria (`1001`).

<!-- vale off -->

| uid | name | department | occupation |
| --- | --- | --- | --- |
| 1000 | Jake | IT | Engineer |
| 1002 | John | DATA | Data analyst |
| 1003 | David | HR | Recruiter |

<!-- vale on -->

### Example 1: Copying a specific field

For each search result, the following query finds the row in the `employee_lookup_table` in which `uid` equals `id` and copies the `department` field from that row. The query ends with the [`fields`]({{site.url}}{{site.baseurl}}/sql-and-ppl/ppl/commands/fields/) and [`sort`]({{site.url}}{{site.baseurl}}/sql-and-ppl/ppl/commands/sort/) commands so that the results have a consistent field and row order:

```sql
source = employee_source_table
  | lookup employee_lookup_table uid AS id REPLACE department
  | fields id, name, occupation, department
  | sort id
```
{% include copy.html %}

Because the `employee_source_table` does not contain a `department` field, the `department` field is added to the search results. Maria's row has no match, so it contains `null` in the `department` field:

<!-- vale off -->

| id | name | occupation | department |
| --- | --- | --- | --- |
| 1000 | Jake | Engineer | IT |
| 1001 | Maria | Designer | null |
| 1002 | John | Analyst | DATA |
| 1003 | David | null | HR |

<!-- vale on -->

### Example 2: Comparing `replace` and `append` for an existing field

The following queries find the row in which `uid` equals `id` and copy the `occupation` field from the lookup index into the existing `occupation` field in the search results. The `replace` and `append` strategies produce different results only for search results that already have a value in the `occupation` field.

The following query specifies the `replace` strategy:

```sql
source = employee_source_table
  | lookup employee_lookup_table uid AS id REPLACE occupation
  | fields id, name, occupation
  | sort id
```
{% include copy.html %}

The lookup value overwrites the `occupation` field in every matched row. For example, `Analyst` is replaced with `Data analyst` for John. Because the lookup index has no row for Maria, her `occupation` is overwritten with `null`:

<!-- vale off -->

| id | name | occupation |
| --- | --- | --- |
| 1000 | Jake | Engineer |
| 1001 | Maria | null |
| 1002 | John | Data analyst |
| 1003 | David | Recruiter |

<!-- vale on -->

The following query specifies the `append` strategy:

```sql
source = employee_source_table
  | lookup employee_lookup_table uid AS id APPEND occupation
  | fields id, name, occupation
  | sort id
```
{% include copy.html %}

Existing `occupation` values are unchanged, and the lookup value is set only in rows in which the `occupation` field is `null`. David's `occupation` is `null`, so the `append` strategy sets it to `Recruiter`:

<!-- vale off -->

| id | name | occupation |
| --- | --- | --- |
| 1000 | Jake | Engineer |
| 1001 | Maria | Designer |
| 1002 | John | Analyst |
| 1003 | David | Recruiter |

<!-- vale on -->

### Example 3: Copying all fields

If you omit `<inputFields>`, the `lookup` command copies every field in the lookup index except the fields used for matching. The following query finds rows using both `uid AS id` and the `name` field, so only the `department` and `occupation` fields are copied. Using the `name` field for matching prevents the existing `name` values from being overwritten:

```sql
source = employee_source_table
  | lookup employee_lookup_table uid AS id, name
  | fields id, name, occupation, department
  | sort id
```
{% include copy.html %}

The `employee_source_table` already contains an `occupation` field. Because the default strategy is `replace`, the `occupation` value from the lookup index overwrites the original value. For example, `Analyst` becomes `Data analyst` for John, and `Designer` becomes `null` for Maria:

<!-- vale off -->

| id | name | occupation | department |
| --- | --- | --- | --- |
| 1000 | Jake | Engineer | IT |
| 1001 | Maria | null | null |
| 1002 | John | Data analyst | DATA |
| 1003 | David | Recruiter | HR |

<!-- vale on -->

### Example 4: Copying a field into a new field

If the output field does not exist in the search results, the `lookup` command adds it and leaves the existing fields unchanged. The following query copies the `occupation` field from the lookup index into a new `job_title` field:

```sql
source = employee_source_table
  | lookup employee_lookup_table uid AS id REPLACE occupation AS job_title
  | fields id, name, occupation, job_title
  | sort id
```
{% include copy.html %}

The existing `occupation` field is unchanged:

<!-- vale off -->

| id | name | occupation | job_title |
| --- | --- | --- | --- |
| 1000 | Jake | Engineer | Engineer |
| 1001 | Maria | Designer | null |
| 1002 | John | Analyst | Data analyst |
| 1003 | David | null | Recruiter |

<!-- vale on -->

### Example 5: Finding multiple matching rows

If the lookup index contains more than one row with a matching field, the `lookup` command returns one row for each matching row. For example, the `employee_project_table` contains one row for each project an employee works on. David (`1003`) works on two projects:

<!-- vale off -->

| uid | project |
| --- | --- |
| 1000 | Search |
| 1002 | Search |
| 1003 | Hiring |
| 1003 | Onboarding |

<!-- vale on -->

The following query copies the `project` field from the `employee_project_table`:

```sql
source = employee_source_table
  | lookup employee_project_table uid AS id REPLACE project
  | fields id, name, project
  | sort id, project
```
{% include copy.html %}

The results contain one row for each of David's projects:

<!-- vale off -->

| id | name | project |
| --- | --- | --- |
| 1000 | Jake | Search |
| 1001 | Maria | null |
| 1002 | John | Search |
| 1003 | David | Hiring |
| 1003 | David | Onboarding |

<!-- vale on -->

If the lookup index unintentionally contains more than one row with a matching field, for example, because it stores historical records or because the same data was indexed twice, the search results contain duplicate rows.

## Related documentation

- [`join` command]({{site.url}}{{site.baseurl}}/sql-and-ppl/ppl/commands/join/)
