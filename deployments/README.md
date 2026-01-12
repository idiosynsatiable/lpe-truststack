# LPE-TrustStack Deployment Guide

This guide provides instructions for deploying the LPE-TrustStack system using Docker and Kubernetes.

## 1. Docker Deployment (Local)

This method is suitable for local development and testing.

### Prerequisites

- Docker & Docker Compose
- Node.js (for building services)
- Rust (for building LPE)

### Build Steps

1.  **Build Rust Binaries**:
    The `Dockerfile.rust` is a multi-stage build. It will compile the Rust code and create a slim final image.

2.  **Build Node.js Services**:
    Before building the Docker images for the Node.js services, you must first compile the TypeScript source code.

    ```bash
    # From the root of the monorepo
    cd services/paasn && npm run build
    cd ../audit-engine && npm run build
    # ... and so on for all services
    ```

3.  **Build Docker Images**:
    From the `deployments/docker` directory, run:

    ```bash
    docker build -f Dockerfile.rust -t lpe-rust:latest ../../
    docker build -f Dockerfile.paasn -t lpe-paasn:latest ../../
    # ... and so on for all services
    ```

### Running with Docker Compose

A `docker-compose.yaml` file is provided to orchestrate the services.

```bash
# From the deployments/docker directory
docker-compose up -d
```

This will start all services and create a shared volume for the LPE database.

## 2. Kubernetes Deployment

This method is recommended for production environments.

### Prerequisites

- A running Kubernetes cluster
- `kubectl` configured to access the cluster
- `kustomize` installed
- A container registry (e.g., Docker Hub, GCR, ECR) to host your images

### Build & Push Images

1.  Build all the Docker images as described in the Docker section.
2.  Tag and push the images to your container registry.

    ```bash
    docker tag lpe-rust:latest your-registry/lpe-rust:latest
    docker push your-registry/lpe-rust:latest
    # Repeat for all images
    ```

3.  Update the `image` fields in the Kubernetes deployment YAML files (`*.deployment.yaml`) to point to your registry.

### Deploy with Kustomize

1.  **Configure Secrets**: Before deploying, you must update the placeholder values in `deployments/k8s/kustomization.yaml` with your actual production secrets.

    ```yaml
    secretGenerator:
      - name: lpe-secrets
        literals:
          - STRIPE_SECRET_KEY="sk_live_..."
          - STRIPE_WEBHOOK_SECRET="whsec_..."
          - LICENSE_SIGNING_SEED_HEX="...your-secure-seed..."
          - LICENSE_PUBKEY_B64="...your-derived-pubkey..."
    ```

2.  **Apply the Configuration**:

    ```bash
    # From the deployments/k8s directory
    kustomize build . | kubectl apply -f -
    ```

This will create the `lpe-truststack` namespace and deploy all the services, config maps, and secrets to your cluster.

### Accessing Services

By default, the services are exposed via `ClusterIP`, meaning they are only accessible from within the cluster. To expose them externally, you will need to create Ingress resources.

An example Ingress configuration is provided in `ingress.yaml.example`.
