import requests
import sys
from datetime import datetime
import json

class LeesIsDuidelikAPITester:
    def __init__(self, base_url="https://app-preview-237.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.learner_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.school_id = None
        self.school_code = None
        self.test_text_id = None
        self.test_listening_text_id = None
        self.test_learner_id = None
        print(f"🎯 Testing Lees is Duidelik API at {base_url}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, print_response=False):
        """Run a single API test"""
        url = f"{self.base_url}{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if print_response and response.content:
                    try:
                        response_data = response.json()
                        print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    except:
                        print(f"   Response: {response.text[:200]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.content:
                    try:
                        error_data = response.json()
                        print(f"   Error: {error_data}")
                    except:
                        print(f"   Error: {response.text[:200]}")

            return success, response.json() if success and response.content else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login functionality"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "/auth/admin/login",
            200,
            data={"email": "admin@leesisduidelik.co.za", "password": "Admin123!"},
            print_response=True
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   🔑 Admin token obtained")
            return True
        return False

    def test_admin_me_endpoint(self):
        """Test admin /me endpoint"""
        if not self.admin_token:
            print("❌ Admin token not available for /me test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        success, response = self.run_test(
            "Admin Me Endpoint",
            "GET",
            "/auth/me",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_school_registration(self):
        """Test school registration endpoint"""
        school_data = {
            "school_name": "Test Primary School",
            "contact_person": "Test Teacher",
            "contact_email": "teacher@testschool.co.za",
            "contact_whatsapp": "0821234567",
            "contact_phone": "0121234567",
            "principal_contact": "Principal Test 0121234568",
            "school_email": "admin@testschool.co.za",
            "learner_count": 50
        }
        
        success, response = self.run_test(
            "School Registration",
            "POST",
            "/schools/register",
            200,
            data=school_data,
            print_response=True
        )
        if success and 'id' in response:
            self.school_id = response['id']
            print(f"   🏫 School registered with ID: {self.school_id}")
        return success

    def test_get_schools(self):
        """Test getting schools list (admin only)"""
        if not self.admin_token:
            print("❌ Admin token not available for schools list test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        success, response = self.run_test(
            "Get Schools List",
            "GET",
            "/schools",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_generate_school_code(self):
        """Test generating school code"""
        if not self.admin_token or not self.school_id:
            print("❌ Admin token or school ID not available for school code generation")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        code_data = {
            "school_id": self.school_id,
            "max_uses": 100,
            "note": "Test school code for automated testing"
        }
        
        success, response = self.run_test(
            "Generate School Code",
            "POST",
            f"/schools/{self.school_id}/generate-code",
            200,
            data=code_data,
            headers=headers,
            print_response=True
        )
        if success and 'code' in response:
            self.school_code = response['code']
            print(f"   🔑 School code generated: {self.school_code}")
        return success

    def test_get_school_codes(self):
        """Test getting school codes list"""
        if not self.admin_token:
            print("❌ Admin token not available for school codes test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        success, response = self.run_test(
            "Get School Codes",
            "GET",
            "/school-codes",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_learner_registration_with_school_code(self):
        """Test learner registration using school code"""
        if not self.school_code:
            print("❌ School code not available for learner registration test")
            return False

        learner_data = {
            "name": "Test",
            "surname": "Learner",
            "grade": 3,
            "username": f"testlearner_{datetime.now().strftime('%H%M%S')}",
            "password": "TestPass123!",
            "parent_permission": True,
            "invitation_code": self.school_code
        }
        
        success, response = self.run_test(
            "Learner Registration with School Code",
            "POST",
            "/auth/learner/register",
            200,
            data=learner_data,
            print_response=True
        )
        if success and 'access_token' in response:
            self.learner_token = response['access_token']
            print(f"   🎓 Learner registered and token obtained")
        return success

    def test_learner_login(self):
        """Test learner login"""
        # This test relies on a learner being registered first
        if not self.learner_token:
            print("❌ No learner token available - registration may have failed")
            return False
        
        # Test learner /me endpoint instead of login since we already have token
        headers = {"Authorization": f"Bearer {self.learner_token}"}
        success, response = self.run_test(
            "Learner Me Endpoint",
            "GET",
            "/auth/me",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_password_login_flow(self):
        """Test the actual login flow with username/password"""
        # Create a test user first with regular invitation code
        if not self.admin_token:
            return False
            
        # Generate a regular invitation code first
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        invite_success, invite_response = self.run_test(
            "Generate Invitation Code",
            "POST",
            "/invitations/generate",
            200,
            data={"note": "Test invitation for login flow"},
            headers=headers
        )
        
        if not invite_success or 'code' not in invite_response:
            print("❌ Failed to generate invitation code")
            return False
            
        invitation_code = invite_response['code']
        
        # Register learner with this code
        test_username = f"logintest_{datetime.now().strftime('%H%M%S')}"
        test_password = "LoginTest123!"
        
        learner_data = {
            "name": "Login",
            "surname": "Test",
            "grade": 2,
            "username": test_username,
            "password": test_password,
            "parent_permission": True,
            "invitation_code": invitation_code
        }
        
        reg_success, reg_response = self.run_test(
            "Register Test Learner for Login",
            "POST",
            "/auth/learner/register",
            200,
            data=learner_data
        )
        
        if not reg_success:
            print("❌ Failed to register test learner")
            return False
        
        # Store learner info for later tests
        if 'user_id' in reg_response:
            self.test_learner_id = reg_response['user_id']
        
        # Now test actual login
        login_success, login_response = self.run_test(
            "Learner Login Flow",
            "POST",
            "/auth/learner/login",
            200,
            data={"username": test_username, "password": test_password},
            print_response=True
        )
        
        return login_success

    def test_create_text_with_questions(self):
        """Test creating text with questions (comprehension)"""
        if not self.admin_token:
            print("❌ Admin token not available for text creation test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        text_data = {
            "title": "Test Begripstoets",
            "content": "Die son skyn helder. Die kinders speel in die tuin. Hulle is gelukkig.",
            "grade_level": 3,
            "text_type": "comprehension",
            "questions": [
                {
                    "question_text": "Waar speel die kinders?",
                    "question_type": "multiple_choice",
                    "options": ["In die huis", "In die tuin", "By die skool", "In die park"],
                    "correct_answer": "In die tuin",
                    "points": 10
                },
                {
                    "question_text": "Hoe voel die kinders?",
                    "question_type": "typed",
                    "correct_answer": "gelukkig",
                    "points": 10
                }
            ]
        }
        
        success, response = self.run_test(
            "Create Text with Questions",
            "POST",
            "/texts",
            200,
            data=text_data,
            headers=headers,
            print_response=True
        )
        if success and 'id' in response:
            self.test_text_id = response['id']
            print(f"   📝 Text created with ID: {self.test_text_id}")
        return success

    def test_create_listening_text(self):
        """Test creating listening text"""
        if not self.admin_token:
            print("❌ Admin token not available for listening text creation")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        text_data = {
            "title": "Test Luistertoets",
            "content": "Luister na die klanke en beantwoord die vrae.",
            "grade_level": 2,
            "text_type": "listening",
            "questions": [
                {
                    "question_text": "Watter klank hoor jy eerste?",
                    "question_type": "multiple_choice",
                    "options": ["A", "E", "I", "O"],
                    "correct_answer": "A",
                    "points": 5
                }
            ]
        }
        
        success, response = self.run_test(
            "Create Listening Text",
            "POST",
            "/texts",
            200,
            data=text_data,
            headers=headers,
            print_response=True
        )
        if success and 'id' in response:
            self.test_listening_text_id = response['id']
            print(f"   🎧 Listening text created with ID: {self.test_listening_text_id}")
        return success

    def test_get_texts(self):
        """Test getting texts list"""
        success, response = self.run_test(
            "Get Texts List",
            "GET",
            "/texts",
            200,
            print_response=True
        )
        return success

    def test_get_texts_by_type(self):
        """Test getting texts filtered by type"""
        success, response = self.run_test(
            "Get Comprehension Texts",
            "GET",
            "/texts?text_type=comprehension",
            200,
            print_response=True
        )
        return success

    def test_learner_detail_endpoint(self):
        """Test individual learner detail endpoint"""
        if not self.admin_token or not hasattr(self, 'test_learner_id'):
            print("❌ Admin token or test learner ID not available")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        # Use the learner from registration test
        learner_id = getattr(self, 'test_learner_id', self.learner_token)
        
        # If we don't have specific learner ID, get from learners list first
        if not hasattr(self, 'test_learner_id'):
            # Get all progress first to find a learner ID
            progress_success, progress_response = self.run_test(
                "Get All Progress (to find learner)",
                "GET",
                "/progress/all",
                200,
                headers=headers
            )
            if progress_success and progress_response and len(progress_response) > 0:
                learner_id = progress_response[0]['learner']['id']
            else:
                print("❌ No learners found for detail test")
                return False
        
        success, response = self.run_test(
            "Get Learner Detail",
            "GET",
            f"/learners/{learner_id}",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_update_learner_contact(self):
        """Test updating learner contact details"""
        if not self.admin_token:
            print("❌ Admin token not available for learner update test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        # Get a learner ID first
        progress_success, progress_response = self.run_test(
            "Get All Progress (for update)",
            "GET",
            "/progress/all",
            200,
            headers=headers
        )
        
        if not progress_success or not progress_response or len(progress_response) == 0:
            print("❌ No learners found for update test")
            return False
        
        learner_id = progress_response[0]['learner']['id']
        
        update_data = {
            "parent_email": "updated_parent@test.com",
            "parent_whatsapp": "0821234567",
            "parent_phone": "0123456789"
        }
        
        success, response_data = self.run_test(
            "Update Learner Contact Details",
            "PUT",
            f"/learners/{learner_id}",
            200,
            data=update_data,
            headers=headers,
            print_response=True
        )
        return success

    def test_notification_generator(self):
        """Test notification generator endpoint"""
        if not self.admin_token:
            print("❌ Admin token not available for notification test")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        # Get a learner ID first
        progress_success, progress_response = self.run_test(
            "Get All Progress (for notification)",
            "GET",
            "/progress/all",
            200,
            headers=headers
        )
        
        if not progress_success or not progress_response or len(progress_response) == 0:
            print("❌ No learners found for notification test")
            return False
        
        learner_id = progress_response[0]['learner']['id']
        
        notification_data = {
            "learner_id": learner_id,
            "message_type": "progress_report"
        }
        
        success, response = self.run_test(
            "Generate Notification Message",
            "POST",
            "/notifications/generate",
            200,
            data=notification_data,
            headers=headers,
            print_response=True
        )
        return success

    def test_get_notifications(self):
        """Test getting notifications list"""
        if not self.admin_token:
            print("❌ Admin token not available for notifications list")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        success, response = self.run_test(
            "Get Notifications List",
            "GET",
            "/notifications",
            200,
            headers=headers,
            print_response=True
        )
        return success

    def test_api_health(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Health Check",
            "GET",
            "/",
            200,
            print_response=True
        )
        return success

def main():
    """Main test execution"""
    print("🚀 Starting Lees is Duidelik API Tests")
    print("=" * 60)
    
    tester = LeesIsDuidelikAPITester()
    
    # Test sequence - order matters for dependent tests
    test_results = []
    
    # Basic API health
    test_results.append(("API Health", tester.test_api_health()))
    
    # Admin functionality tests
    test_results.append(("Admin Login", tester.test_admin_login()))
    test_results.append(("Admin Me Endpoint", tester.test_admin_me_endpoint()))
    
    # School management tests
    test_results.append(("School Registration", tester.test_school_registration()))
    test_results.append(("Get Schools", tester.test_get_schools()))
    test_results.append(("Generate School Code", tester.test_generate_school_code()))
    test_results.append(("Get School Codes", tester.test_get_school_codes()))
    
    # Learner functionality tests
    test_results.append(("Learner Registration", tester.test_learner_registration_with_school_code()))
    test_results.append(("Learner Authentication", tester.test_learner_login()))
    test_results.append(("Learner Login Flow", tester.test_password_login_flow()))
    
    # NEW FEATURES TESTING - Text Management with Questions
    test_results.append(("Create Text with Questions", tester.test_create_text_with_questions()))
    test_results.append(("Create Listening Text", tester.test_create_listening_text()))
    test_results.append(("Get Texts List", tester.test_get_texts()))
    test_results.append(("Get Texts by Type", tester.test_get_texts_by_type()))
    
    # NEW FEATURES TESTING - Learner Management
    test_results.append(("Get Learner Detail", tester.test_learner_detail_endpoint()))
    test_results.append(("Update Learner Contact", tester.test_update_learner_contact()))
    
    # NEW FEATURES TESTING - Notification Generator  
    test_results.append(("Generate Notification", tester.test_notification_generator()))
    test_results.append(("Get Notifications List", tester.test_get_notifications()))
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status} {test_name}")
    
    passed_tests = sum(1 for _, result in test_results if result)
    total_tests = len(test_results)
    
    print(f"\n🎯 Overall: {passed_tests}/{total_tests} test groups passed")
    print(f"🔧 API calls: {tester.tests_passed}/{tester.tests_run} individual tests passed")
    
    # Return 0 for success, 1 for failure
    return 0 if passed_tests == total_tests else 1

if __name__ == "__main__":
    sys.exit(main())