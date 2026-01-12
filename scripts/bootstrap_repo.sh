#!/bin/bash
set -e

# LPE-TrustStack GitHub Repository Bootstrap Script
# This script creates a GitHub repository, pushes code, and configures all settings

REPO_NAME="lpe-truststack"
REPO_DESCRIPTION="Production-ready Local Provenance Engine with SOC2 compliance automation, insurance-grade risk scoring, and Stripe billing"
GITHUB_ORG="${GITHUB_ORG:-}"  # Optional: set to use an org instead of personal account

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== LPE-TrustStack Repository Bootstrap ===${NC}"
echo ""

# Check prerequisites
if ! command -v gh &> /dev/null; then
    echo -e "${RED}Error: GitHub CLI (gh) is not installed${NC}"
    echo "Install it from: https://cli.github.com/"
    exit 1
fi

if ! gh auth status &> /dev/null; then
    echo -e "${RED}Error: Not authenticated with GitHub CLI${NC}"
    echo "Run: gh auth login"
    exit 1
fi

# Create repository
echo -e "${YELLOW}Creating GitHub repository...${NC}"
if [ -n "$GITHUB_ORG" ]; then
    REPO_FULL_NAME="$GITHUB_ORG/$REPO_NAME"
    gh repo create "$REPO_FULL_NAME" \
        --description "$REPO_DESCRIPTION" \
        --public \
        --confirm
else
    REPO_FULL_NAME="$(gh api user --jq .login)/$REPO_NAME"
    gh repo create "$REPO_NAME" \
        --description "$REPO_DESCRIPTION" \
        --public \
        --confirm
fi

echo -e "${GREEN}✓ Repository created: $REPO_FULL_NAME${NC}"

# Initialize git if not already done
if [ ! -d .git ]; then
    git init
    git add .
    git commit -m "Initial commit: Complete LPE-TrustStack system"
fi

# Add remote and push
echo -e "${YELLOW}Pushing code to GitHub...${NC}"
git remote add origin "https://github.com/$REPO_FULL_NAME.git" 2>/dev/null || \
    git remote set-url origin "https://github.com/$REPO_FULL_NAME.git"
git branch -M main
git push -u origin main --force

echo -e "${GREEN}✓ Code pushed to main branch${NC}"

# Enable branch protection
echo -e "${YELLOW}Configuring branch protection...${NC}"
gh api repos/"$REPO_FULL_NAME"/branches/main/protection \
    --method PUT \
    --field required_status_checks[strict]=true \
    --field required_status_checks[contexts][]=trust-gate \
    --field required_status_checks[contexts][]=build-rust \
    --field required_status_checks[contexts][]=build-services \
    --field enforce_admins=true \
    --field required_pull_request_reviews[required_approving_review_count]=1 \
    --field required_pull_request_reviews[dismiss_stale_reviews]=true \
    --field restrictions=null \
    --silent 2>/dev/null || echo -e "${YELLOW}Note: Branch protection requires GitHub Pro/Team${NC}"

echo -e "${GREEN}✓ Branch protection configured${NC}"

# Set repository secrets
echo -e "${YELLOW}Setting up repository secrets...${NC}"
echo ""
echo "Please provide the following secrets (press Enter to skip):"
echo ""

read -p "STRIPE_SECRET_KEY (sk_test_...): " STRIPE_SECRET_KEY
if [ -n "$STRIPE_SECRET_KEY" ]; then
    gh secret set STRIPE_SECRET_KEY --body "$STRIPE_SECRET_KEY" --repo "$REPO_FULL_NAME"
    echo -e "${GREEN}✓ STRIPE_SECRET_KEY set${NC}"
fi

read -p "STRIPE_WEBHOOK_SECRET (whsec_...): " STRIPE_WEBHOOK_SECRET
if [ -n "$STRIPE_WEBHOOK_SECRET" ]; then
    gh secret set STRIPE_WEBHOOK_SECRET --body "$STRIPE_WEBHOOK_SECRET" --repo "$REPO_FULL_NAME"
    echo -e "${GREEN}✓ STRIPE_WEBHOOK_SECRET set${NC}"
fi

read -p "LICENSE_SIGNING_SEED_HEX (64 hex chars): " LICENSE_SIGNING_SEED_HEX
if [ -n "$LICENSE_SIGNING_SEED_HEX" ]; then
    gh secret set LICENSE_SIGNING_SEED_HEX --body "$LICENSE_SIGNING_SEED_HEX" --repo "$REPO_FULL_NAME"
    echo -e "${GREEN}✓ LICENSE_SIGNING_SEED_HEX set${NC}"
else
    # Generate a random seed
    GENERATED_SEED=$(openssl rand -hex 32)
    gh secret set LICENSE_SIGNING_SEED_HEX --body "$GENERATED_SEED" --repo "$REPO_FULL_NAME"
    echo -e "${GREEN}✓ LICENSE_SIGNING_SEED_HEX generated and set${NC}"
    echo -e "${YELLOW}  Generated seed: $GENERATED_SEED${NC}"
    echo -e "${YELLOW}  SAVE THIS SECURELY - you'll need it for key rotation${NC}"
fi

# Set repository variables
echo -e "${YELLOW}Setting repository variables...${NC}"
gh variable set RISK_SCORE_THRESHOLD --body "70" --repo "$REPO_FULL_NAME"
gh variable set MIN_COVERAGE --body "80" --repo "$REPO_FULL_NAME"

echo -e "${GREEN}✓ Repository variables set${NC}"

# Enable GitHub Actions
echo -e "${YELLOW}Enabling GitHub Actions...${NC}"
gh api repos/"$REPO_FULL_NAME"/actions/permissions \
    --method PUT \
    --field enabled=true \
    --field allowed_actions=all \
    --silent

echo -e "${GREEN}✓ GitHub Actions enabled${NC}"

# Create environments
echo -e "${YELLOW}Creating deployment environments...${NC}"
gh api repos/"$REPO_FULL_NAME"/environments/production --method PUT --silent 2>/dev/null || true
gh api repos/"$REPO_FULL_NAME"/environments/staging --method PUT --silent 2>/dev/null || true

echo -e "${GREEN}✓ Environments created${NC}"

# Enable vulnerability alerts
echo -e "${YELLOW}Enabling security features...${NC}"
gh api repos/"$REPO_FULL_NAME"/vulnerability-alerts --method PUT --silent 2>/dev/null || true
gh api repos/"$REPO_FULL_NAME"/automated-security-fixes --method PUT --silent 2>/dev/null || true

echo -e "${GREEN}✓ Security features enabled${NC}"

# Summary
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ Repository bootstrap complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Repository URL: https://github.com/$REPO_FULL_NAME"
echo "Actions URL: https://github.com/$REPO_FULL_NAME/actions"
echo ""
echo "Next steps:"
echo "1. Review and merge any pending pull requests"
echo "2. Configure Vercel deployment for the portal"
echo "3. Set up monitoring and alerting"
echo "4. Review the OPERATOR_PLAYBOOK.md for operational procedures"
echo ""
