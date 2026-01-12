use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Event schema version for forward compatibility
pub const EVENT_SCHEMA_VERSION: &str = "1.0";

/// All mandatory event types in the Trust Operating System
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "event_type", rename_all = "snake_case")]
pub enum TrustEvent {
    ArtifactSigned(ArtifactSignedEvent),
    PolicyVersioned(PolicyVersionedEvent),
    DecisionIntent(DecisionIntentEvent),
    OverrideGranted(OverrideGrantedEvent),
    AiGeneration(AiGenerationEvent),
    AiDeployment(AiDeploymentEvent),
    ConfigChange(ConfigChangeEvent),
    RiskScoreComputed(RiskScoreComputedEvent),
    EvidenceExported(EvidenceExportedEvent),
    LicenseIssued(LicenseIssuedEvent),
    VendorCapsuleGenerated(VendorCapsuleGeneratedEvent),
    IncidentEvent(IncidentEventData),
}

/// Base fields required for all events
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct EventMetadata {
    pub schema_version: String,
    pub event_id: String,
    pub timestamp: String,
    pub actor: String,
    pub signature: Option<String>,
}

/// Artifact signed event - core provenance
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ArtifactSignedEvent {
    pub metadata: EventMetadata,
    pub artifact_hash: String,
    pub artifact_name: String,
    pub signer_pubkey: String,
    pub signature: String,
    pub context: HashMap<String, serde_json::Value>,
}

/// Policy versioned event - policy lifecycle
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct PolicyVersionedEvent {
    pub metadata: EventMetadata,
    pub policy_id: String,
    pub version: String,
    pub policy_hash: String,
    pub effective_date: String,
    pub author: String,
    pub changes: Vec<String>,
}

/// Decision intent event - human decision provenance
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DecisionIntentEvent {
    pub metadata: EventMetadata,
    pub decision_id: String,
    pub decision_type: DecisionType,
    pub subject: String,
    pub reason: String,
    pub approver: String,
    pub expires_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum DecisionType {
    Approve,
    Reject,
    Defer,
}

/// Override granted event - policy override tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct OverrideGrantedEvent {
    pub metadata: EventMetadata,
    pub override_id: String,
    pub policy_id: String,
    pub reason: String,
    pub granted_by: String,
    pub expires_at: String,
    pub conditions: Vec<String>,
}

/// AI generation event - AI output provenance
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AiGenerationEvent {
    pub metadata: EventMetadata,
    pub generation_id: String,
    pub model: String,
    pub model_version: String,
    pub prompt_hash: String,
    pub output_hash: String,
    pub parameters: HashMap<String, serde_json::Value>,
    pub deterministic: bool,
}

/// AI deployment event - AI system deployment tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AiDeploymentEvent {
    pub metadata: EventMetadata,
    pub deployment_id: String,
    pub model: String,
    pub model_version: String,
    pub environment: String,
    pub generation_ids: Vec<String>,
    pub approval_chain: Vec<String>,
}

/// Config change event - system configuration tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ConfigChangeEvent {
    pub metadata: EventMetadata,
    pub config_id: String,
    pub config_type: String,
    pub before_hash: Option<String>,
    pub after_hash: String,
    pub diff: String,
    pub approved_by: String,
}

/// Risk score computed event - risk assessment tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RiskScoreComputedEvent {
    pub metadata: EventMetadata,
    pub subject: String,
    pub score: f64,
    pub grade: String,
    pub factors: HashMap<String, f64>,
    pub insurability: String,
    pub computed_at: String,
}

/// Evidence exported event - audit trail
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct EvidenceExportedEvent {
    pub metadata: EventMetadata,
    pub export_id: String,
    pub export_type: String,
    pub start_date: String,
    pub end_date: String,
    pub record_count: usize,
    pub bundle_hash: String,
    pub recipient: String,
}

/// License issued event - licensing tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LicenseIssuedEvent {
    pub metadata: EventMetadata,
    pub license_id: String,
    pub org_id: String,
    pub plan: String,
    pub seats: usize,
    pub features: Vec<String>,
    pub issued_at: String,
    pub expires_at: String,
}

/// Vendor capsule generated event - vendor trust
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct VendorCapsuleGeneratedEvent {
    pub metadata: EventMetadata,
    pub capsule_id: String,
    pub vendor_id: String,
    pub attestations: Vec<String>,
    pub sbom_hash: String,
    pub capsule_hash: String,
    pub valid_until: String,
}

/// Incident event - security incident tracking
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct IncidentEventData {
    pub metadata: EventMetadata,
    pub incident_id: String,
    pub severity: IncidentSeverity,
    pub incident_type: String,
    pub description: String,
    pub affected_systems: Vec<String>,
    pub responder: String,
    pub status: IncidentStatus,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum IncidentSeverity {
    Critical,
    High,
    Medium,
    Low,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum IncidentStatus {
    Detected,
    Investigating,
    Contained,
    Resolved,
}

impl TrustEvent {
    /// Get the event metadata
    pub fn metadata(&self) -> &EventMetadata {
        match self {
            TrustEvent::ArtifactSigned(e) => &e.metadata,
            TrustEvent::PolicyVersioned(e) => &e.metadata,
            TrustEvent::DecisionIntent(e) => &e.metadata,
            TrustEvent::OverrideGranted(e) => &e.metadata,
            TrustEvent::AiGeneration(e) => &e.metadata,
            TrustEvent::AiDeployment(e) => &e.metadata,
            TrustEvent::ConfigChange(e) => &e.metadata,
            TrustEvent::RiskScoreComputed(e) => &e.metadata,
            TrustEvent::EvidenceExported(e) => &e.metadata,
            TrustEvent::LicenseIssued(e) => &e.metadata,
            TrustEvent::VendorCapsuleGenerated(e) => &e.metadata,
            TrustEvent::IncidentEvent(e) => &e.metadata,
        }
    }

    /// Get the event type as a string
    pub fn event_type(&self) -> &str {
        match self {
            TrustEvent::ArtifactSigned(_) => "artifact_signed",
            TrustEvent::PolicyVersioned(_) => "policy_versioned",
            TrustEvent::DecisionIntent(_) => "decision_intent",
            TrustEvent::OverrideGranted(_) => "override_granted",
            TrustEvent::AiGeneration(_) => "ai_generation",
            TrustEvent::AiDeployment(_) => "ai_deployment",
            TrustEvent::ConfigChange(_) => "config_change",
            TrustEvent::RiskScoreComputed(_) => "risk_score_computed",
            TrustEvent::EvidenceExported(_) => "evidence_exported",
            TrustEvent::LicenseIssued(_) => "license_issued",
            TrustEvent::VendorCapsuleGenerated(_) => "vendor_capsule_generated",
            TrustEvent::IncidentEvent(_) => "incident_event",
        }
    }

    /// Validate event schema
    pub fn validate(&self) -> Result<(), String> {
        let meta = self.metadata();
        
        if meta.schema_version != EVENT_SCHEMA_VERSION {
            return Err(format!(
                "Invalid schema version: expected {}, got {}",
                EVENT_SCHEMA_VERSION, meta.schema_version
            ));
        }

        if meta.event_id.is_empty() {
            return Err("Event ID cannot be empty".to_string());
        }

        if meta.actor.is_empty() {
            return Err("Actor cannot be empty".to_string());
        }

        // Type-specific validation
        match self {
            TrustEvent::ArtifactSigned(e) => {
                if e.artifact_hash.is_empty() {
                    return Err("Artifact hash cannot be empty".to_string());
                }
                if e.signature.is_empty() {
                    return Err("Signature cannot be empty".to_string());
                }
            }
            TrustEvent::PolicyVersioned(e) => {
                if e.policy_id.is_empty() {
                    return Err("Policy ID cannot be empty".to_string());
                }
            }
            TrustEvent::RiskScoreComputed(e) => {
                if !(0.0..=100.0).contains(&e.score) {
                    return Err("Risk score must be between 0 and 100".to_string());
                }
            }
            _ => {}
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_artifact_signed_event() {
        let event = TrustEvent::ArtifactSigned(ArtifactSignedEvent {
            metadata: EventMetadata {
                schema_version: EVENT_SCHEMA_VERSION.to_string(),
                event_id: "evt_001".to_string(),
                timestamp: "2026-01-11T00:00:00Z".to_string(),
                actor: "user@example.com".to_string(),
                signature: Some("sig_...".to_string()),
            },
            artifact_hash: "abc123".to_string(),
            artifact_name: "app.wasm".to_string(),
            signer_pubkey: "pk_...".to_string(),
            signature: "sig_...".to_string(),
            context: HashMap::new(),
        });

        assert!(event.validate().is_ok());
        assert_eq!(event.event_type(), "artifact_signed");
    }

    #[test]
    fn test_risk_score_validation() {
        let mut event = TrustEvent::RiskScoreComputed(RiskScoreComputedEvent {
            metadata: EventMetadata {
                schema_version: EVENT_SCHEMA_VERSION.to_string(),
                event_id: "evt_002".to_string(),
                timestamp: "2026-01-11T00:00:00Z".to_string(),
                actor: "risk-engine".to_string(),
                signature: None,
            },
            subject: "artifact_001".to_string(),
            score: 150.0, // Invalid
            grade: "F".to_string(),
            factors: HashMap::new(),
            insurability: "denied".to_string(),
            computed_at: "2026-01-11T00:00:00Z".to_string(),
        });

        assert!(event.validate().is_err());

        // Fix the score
        if let TrustEvent::RiskScoreComputed(ref mut e) = event {
            e.score = 85.0;
        }

        assert!(event.validate().is_ok());
    }
}
