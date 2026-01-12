_# Runbook: Disaster Recovery

This runbook outlines the procedures for recovering the LPE-TrustStack system in the event of a major outage or data loss. The primary objective is to restore service with minimal data loss and downtime, while maintaining the integrity of the provenance chains.

## 1. Scenarios

This plan covers two primary disaster scenarios:

-   **Scenario A: Service Outage**: One or more services are down, but the underlying databases are intact.
-   **Scenario B: Data Loss**: A database (e.g., LPE, PaaSN, Billing) has been corrupted, lost, or destroyed.

## 2. Recovery Procedures

### Scenario A: Service Outage

**Objective**: Restore service functionality.

1.  **Identify Failed Service(s)**: Use monitoring dashboards (e.g., Kubernetes liveness probes, Prometheus alerts) to identify which service(s) are unresponsive.
2.  **Check Logs**: Investigate the logs for the failed service(s) to diagnose the cause of the outage (e.g., crash loop, resource exhaustion, configuration error).
3.  **Restart Service**: Attempt a rolling restart of the affected deployment.
    ```bash
    kubectl rollout restart deployment/lpe-paasn
    ```
4.  **Scale Up (if resource-related)**: If the outage is due to resource exhaustion, temporarily increase the resource limits and/or replica count for the deployment.
5.  **Verify Recovery**: Once the service is back online, run health checks and a small number of test API calls to confirm it is operating correctly.

### Scenario B: Data Loss

**Objective**: Restore database(s) from backup and verify data integrity.

This procedure assumes that regular, automated backups of all databases (LPE, PaaSN, Billing) are being performed and stored in a separate, secure location (e.g., S3 bucket in a different region).

1.  **Halt All Services**: Immediately stop all LPE-TrustStack services to prevent any further writes or state changes.
    ```bash
    kubectl scale deployment --all --replicas=0
    ```
2.  **Identify Last Known-Good Backup**: Review backup logs and `lpe-daemon` verification logs to identify the most recent backup that is known to be complete and uncorrupted.
3.  **Restore Database(s)**: Restore the identified backup(s) to a new, clean database instance. The exact commands will depend on the database technology (e.g., `sqlite3`, `pg_restore`).
4.  **Run Offline Verification**: Before bringing services back online, run an offline verification of the restored LPE database using the `lpe-cli` tool.
    ```bash
    # Ensure lpe-cli is built and in your PATH
    lpe-cli --db sqlite://./restored_lpe.db verify
    ```
    **This step is critical.** If the verification fails, it indicates the backup itself is corrupt or tampered with. In this case, you must proceed to the next oldest backup and repeat the process.
5.  **Restart Services**: Once data integrity is confirmed, restart all services in the correct order (databases first, then dependent services).
    ```bash
    kubectl scale deployment --all --replicas=1
    ```
6.  **Post-Recovery Verification**: After services are online, perform end-to-end tests, including creating a new record, evaluating it at the policy gate, and generating a license, to ensure the entire system is functioning correctly.
7.  **Record Provenance of Recovery**: Create a signed provenance record detailing the disaster recovery event, including the backup used and the verification results. This maintains the integrity of the audit trail.

## 3. Backup Strategy

-   **Frequency**: Backups should be performed at least daily for all databases.
-   **Storage**: Backups must be stored in a geographically separate location from the production environment.
-   **Encryption**: Backups must be encrypted at rest.
-   **Retention**: A clear retention policy should be in place (e.g., retain daily backups for 7 days, weekly for a month, monthly for a year).
-   **Testing**: The disaster recovery plan, including a full restore and verification, must be tested on a regular basis (e.g., quarterly).
