"""Regression: a re-copy of the last synced text must still reach the peer."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from core import constants as clip_constants  # noqa: E402

clip_constants.LINUX_USE_CLI_UI = True
from clipboard import clipboard_manager as cm  # noqa: E402


class ClipboardDedupTest(unittest.TestCase):
    def setUp(self) -> None:
        self.now = 1000.0
        patcher = patch.object(cm.time, "monotonic", lambda: self.now)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.manager = cm.ClipboardManager.__new__(cm.ClipboardManager)
        self.manager._last_inbound = None
        self.manager._last_outbound = None

    def test_recopy_after_peer_restart_is_sent(self) -> None:
        self.assertTrue(self.manager.should_send("todo"))
        self.now += cm.ClipboardManager.DUPLICATE_WINDOW_SECONDS + 1
        self.assertTrue(self.manager.should_send("todo"))

    def test_payload_equal_to_last_received_is_applied_again(self) -> None:
        self.assertTrue(self.manager.should_apply("phone"))
        self.now += cm.ClipboardManager.DUPLICATE_WINDOW_SECONDS + 1
        self.assertTrue(self.manager.should_apply("phone"))

    def test_applied_payload_is_not_echoed(self) -> None:
        self.assertTrue(self.manager.should_apply("phone"))
        self.now += 3
        self.assertFalse(self.manager.should_send("phone"))
        self.now += cm.ClipboardManager.ECHO_WINDOW_SECONDS
        self.assertTrue(self.manager.should_send("phone"))

    def test_own_payload_bouncing_back_is_not_applied(self) -> None:
        self.assertTrue(self.manager.should_send("mine"))
        self.now += 0.5
        self.assertFalse(self.manager.should_apply("mine"))


if __name__ == "__main__":
    unittest.main()
