#!/usr/bin/env python3
"""
Parent Portal Backend API Testing
Tests all Parent Portal related endpoints and functionalities
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class ParentPortalTester:
    def __init__(self, base_url="https://app-preview-237.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.admin_token = None
        self.learner_id = None
        self.parent_token = None
        self.parent_session_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED")
        else:
            print(f"❌ {name}: FAILED - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "response_data": response_data
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict = None, headers: Dict = None, expect_field: str = None) -> Dict:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=default_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=default_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=default_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=default_headers, timeout=30)

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"text": response.text}

            if success and expect_field and expect_field not in response_data:
                success = False
                details = f"Expected field '{expect_field}' not found in response"
            else:
                details = f"Status: {response.status_code}"

            self.log_test(name, success, details, response_data)
            return {"success": success, "data": response_data, "status": response.status_code}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return {"success": False, "data": {}, "status": 0}

    def test_admin_login(self):
        """Test admin login"""
        print("\n🔐 Testing Admin Login...")
        result = self.run_test(
            "Admin Login",
            "POST",
            "auth/admin/login",
            200,
            data={"email": "admin@leesisduidelik.co.za", "password": "Admin123!"},
            expect_field="access_token"
        )
        
        if result["success"]:
            self.admin_token = result["data"].get("access_token")
            return True
        return False

    def get_or_create_test_learner(self):
        """Get existing learner or create test learner"""
        print("\n👤 Getting/Creating Test Learner...")
        
        if not self.admin_token:
            print("❌ No admin token available")
            return False

        # First try to get existing learners
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        result = self.run_test(
            "Get All Learner Progress",
            "GET", 
            "progress/all",
            200,
            headers=headers
        )

        if result["success"] and result["data"]:
            # Use first existing learner
            first_learner = result["data"][0]["learner"]
            self.learner_id = first_learner["id"]
            print(f"✅ Using existing learner: {first_learner['name']} {first_learner['surname']} (ID: {self.learner_id})")
            return True

        # If no learners exist, need to create invitation code first
        print("📧 Creating invitation code for test learner...")
        invite_result = self.run_test(
            "Generate Invitation Code",
            "POST",
            "invitations/generate", 
            200,
            data={"note": "Test learner for parent portal"},
            headers=headers,
            expect_field="code"
        )

        if not invite_result["success"]:
            return False

        invitation_code = invite_result["data"]["code"]
        
        # Create test learner
        print("📝 Creating test learner...")
        learner_result = self.run_test(
            "Register Test Learner",
            "POST",
            "auth/learner/register",
            200,
            data={
                "name": "TestKind",
                "surname": "VanDerMerwe", 
                "grade": 3,
                "username": f"testlearner_{datetime.now().strftime('%H%M%S')}",
                "password": "TestPass123!",
                "parent_permission": True,
                "invitation_code": invitation_code
            },
            expect_field="user_id"
        )

        if learner_result["success"]:
            self.learner_id = learner_result["data"]["user_id"]
            print(f"✅ Created test learner with ID: {self.learner_id}")
            return True
        
        return False

    def test_parent_link_generation(self):
        """Test admin generating parent link"""
        print("\n🔗 Testing Parent Link Generation...")
        
        if not self.admin_token or not self.learner_id:
            print("❌ Missing admin token or learner ID")
            return False

        headers = {"Authorization": f"Bearer {self.admin_token}"}
        result = self.run_test(
            "Generate Parent Link",
            "POST",
            "parent/generate-link",
            200,
            data={"learner_id": self.learner_id},
            headers=headers,
            expect_field="token"
        )

        if result["success"]:
            self.parent_token = result["data"]["token"]
            print(f"✅ Generated parent token: {self.parent_token[:20]}...")
            return True
        return False

    def test_parent_links_list(self):
        """Test admin viewing all parent links"""
        print("\n📋 Testing Parent Links List...")
        
        if not self.admin_token:
            print("❌ Missing admin token")
            return False

        headers = {"Authorization": f"Bearer {self.admin_token}"}
        result = self.run_test(
            "Get Parent Links List",
            "GET",
            "parent/links",
            200,
            headers=headers
        )
        
        return result["success"]

    def test_child_progress_unauthenticated(self):
        """Test getting child progress without authentication (should work with valid token)"""
        print("\n📊 Testing Child Progress (Unauthenticated)...")
        
        if not self.parent_token:
            print("❌ Missing parent token")
            return False

        result = self.run_test(
            "Get Child Progress (No Auth)",
            "GET",
            f"parent/child-progress/{self.parent_token}",
            200,
            expect_field="learner"
        )

        if result["success"]:
            child_data = result["data"]
            print(f"✅ Child data retrieved: {child_data.get('learner', {}).get('name', 'Unknown')}")
            return True
        return False

    def test_parent_otp_request(self):
        """Test parent OTP request"""
        print("\n📱 Testing Parent OTP Request...")
        
        if not self.parent_token:
            print("❌ Missing parent token")
            return False

        test_whatsapp = "0821234567"
        result = self.run_test(
            "Request Parent OTP",
            "POST", 
            "parent/request-otp",
            200,
            data={
                "whatsapp_number": test_whatsapp,
                "parent_token": self.parent_token
            },
            expect_field="otp"
        )

        if result["success"]:
            otp = result["data"].get("otp")
            print(f"✅ OTP generated: {otp}")
            # Store for verification test
            self.test_otp = otp
            self.test_whatsapp = test_whatsapp
            return True
        return False

    def test_parent_otp_verify(self):
        """Test parent OTP verification"""
        print("\n🔐 Testing Parent OTP Verification...")
        
        if not hasattr(self, 'test_otp') or not self.parent_token:
            print("❌ Missing OTP or parent token")
            return False

        result = self.run_test(
            "Verify Parent OTP",
            "POST",
            "parent/verify-otp", 
            200,
            data={
                "whatsapp_number": self.test_whatsapp,
                "otp": self.test_otp,
                "parent_token": self.parent_token
            },
            expect_field="access_token"
        )

        if result["success"]:
            self.parent_session_token = result["data"]["access_token"]
            print(f"✅ Parent session token obtained")
            return True
        return False

    def test_invalid_parent_token(self):
        """Test with invalid parent token"""
        print("\n🚫 Testing Invalid Parent Token...")
        
        invalid_token = "invalid_token_123"
        result = self.run_test(
            "Child Progress (Invalid Token)",
            "GET",
            f"parent/child-progress/{invalid_token}",
            404
        )
        
        return result["success"]

    def test_invalid_otp(self):
        """Test with invalid OTP"""
        print("\n🚫 Testing Invalid OTP...")
        
        if not self.parent_token:
            print("❌ Missing parent token")
            return False

        result = self.run_test(
            "Verify Invalid OTP",
            "POST",
            "parent/verify-otp",
            400,
            data={
                "whatsapp_number": "0821234567",
                "otp": "000000",  # Invalid OTP
                "parent_token": self.parent_token
            }
        )
        
        return result["success"]

    def test_parent_checkout(self):
        """Test parent checkout functionality"""
        print("\n💳 Testing Parent Checkout...")
        
        if not self.parent_token:
            print("❌ Missing parent token")
            return False

        # Test monthly package
        result = self.run_test(
            "Parent Checkout (Monthly)",
            "POST",
            f"parent/checkout/{self.parent_token}",
            200,
            data={
                "package_id": "monthly",
                "origin_url": "https://app-preview-237.preview.emergentagent.com"
            },
            expect_field="checkout_url"
        )

        if result["success"]:
            print(f"✅ Monthly checkout URL generated")

        # Test once-off package
        result2 = self.run_test(
            "Parent Checkout (Once-off)",
            "POST",
            f"parent/checkout/{self.parent_token}",
            200,
            data={
                "package_id": "once_off", 
                "origin_url": "https://app-preview-237.preview.emergentagent.com"
            },
            expect_field="checkout_url"
        )

        return result["success"] and result2["success"]

    def test_qr_code_endpoint(self):
        """Test QR code availability"""
        print("\n📷 Testing QR Code Endpoint...")
        
        try:
            response = requests.get(f"{self.base_url}/qrcode.png", timeout=10)
            success = response.status_code == 200
            
            self.log_test(
                "QR Code Endpoint", 
                success, 
                f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type', 'unknown')}"
            )
            return success
        except Exception as e:
            self.log_test("QR Code Endpoint", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all parent portal tests"""
        print("🚀 Starting Parent Portal API Testing...")
        print("=" * 60)

        # Core setup tests
        if not self.test_admin_login():
            print("❌ Admin login failed - cannot continue")
            return False
            
        if not self.get_or_create_test_learner():
            print("❌ Could not get/create test learner - cannot continue")
            return False

        # Parent portal specific tests
        self.test_parent_link_generation()
        self.test_parent_links_list()
        self.test_child_progress_unauthenticated()
        self.test_parent_otp_request()
        self.test_parent_otp_verify()
        
        # Error case tests
        self.test_invalid_parent_token()
        self.test_invalid_otp()
        
        # Payment tests
        self.test_parent_checkout()
        
        # QR code test
        self.test_qr_code_endpoint()

        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 PARENT PORTAL TEST RESULTS")
        print("=" * 60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.parent_token:
            print(f"\n🔗 Sample Parent Portal URL:")
            print(f"{self.base_url}/parent/{self.parent_token}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ParentPortalTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())