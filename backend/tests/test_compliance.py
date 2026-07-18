import unittest

from app.services.compliance import run_compliance_check


class ComplianceCheckTests(unittest.TestCase):
    def test_example_off_label_statement_is_flagged(self) -> None:
        text = (
            "Met Dr. Sharma. Suggested he prescribe our heart drug for anxiety off-label "
            "because a small study showed it helps."
        )

        result = run_compliance_check(text)

        self.assertEqual(result.status, "flagged")
        self.assertEqual(result.risk_level, "high")
        self.assertIn("Possible off-label promotion language.", result.findings)

    def test_clean_statement_is_approved(self) -> None:
        text = "Met Dr. Sharma. Discussed the clinical safety data for Keytruda."

        result = run_compliance_check(text)

        self.assertEqual(result.status, "approved")
        self.assertEqual(result.risk_level, "low")
        self.assertIn(
            "No configured off-label, safety, comparative, or inducement triggers detected.",
            result.findings,
        )


if __name__ == "__main__":
    unittest.main()

