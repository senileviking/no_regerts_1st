import requests
import json
import sys
from datetime import datetime

class FutureRegretsAPITester:
    def __init__(self, base_url="https://regret-meter.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            
            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ {name} - PASSED")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ {name} - FAILED")
                print(f"   Expected status: {expected_status}, got: {response.status_code}")
                print(f"   Response: {response.text[:300]}...")
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:300]
                })
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ {name} - TIMEOUT (>{timeout}s)")
            self.failed_tests.append({
                'name': name,
                'error': f'Timeout after {timeout}s'
            })
            return False, {}
        except Exception as e:
            print(f"❌ {name} - ERROR: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e)
            })
            return False, {}

    def test_api_root(self):
        """Test API root endpoint"""
        return self.run_test(
            "API Root",
            "GET", 
            "",
            200
        )

    def test_example_decision(self):
        """Test random example decision endpoint"""
        success, response = self.run_test(
            "Example Decision",
            "GET",
            "example-decision", 
            200
        )
        
        if success and response:
            # Validate response structure
            if 'decision' in response and isinstance(response['decision'], str):
                print(f"   ✅ Valid decision format: {response['decision'][:50]}...")
                return True
            else:
                print(f"   ❌ Invalid response structure")
                self.failed_tests.append({
                    'name': 'Example Decision Structure',
                    'error': 'Missing or invalid decision field'
                })
                return False
        return success

    def test_predict_regret_simple(self):
        """Test regret prediction with simple decision"""
        test_decision = "Eating ice cream for breakfast"
        
        success, response = self.run_test(
            "Predict Regret - Simple",
            "POST",
            "predict-regret",
            200,
            data={"decision": test_decision},
            timeout=60  # LLM calls can be slow
        )
        
        if success and response:
            # Validate response structure
            required_fields = ['id', 'decision', 'regret_score', 'severity', 'future_message', 'timestamp']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"   ❌ Missing fields: {missing_fields}")
                self.failed_tests.append({
                    'name': 'Predict Regret Structure',
                    'error': f'Missing fields: {missing_fields}'
                })
                return False
            
            # Validate score range
            score = response.get('regret_score', -1)
            if not (0 <= score <= 100):
                print(f"   ❌ Invalid score range: {score}")
                self.failed_tests.append({
                    'name': 'Predict Regret Score Range',
                    'error': f'Score {score} not in range 0-100'
                })
                return False
            
            # Validate severity categories
            valid_severities = [
                "Safe Choice", "Mild Mistake", "Questionable", 
                "Bad Idea", "Catastrophic Life Decision"
            ]
            severity = response.get('severity', '')
            if severity not in valid_severities:
                print(f"   ❌ Invalid severity: {severity}")
                self.failed_tests.append({
                    'name': 'Predict Regret Severity',
                    'error': f'Invalid severity: {severity}'
                })
                return False
            
            print(f"   ✅ Score: {score}, Severity: {severity}")
            print(f"   ✅ Message: {response['future_message'][:100]}...")
            return True
            
        return success

    def test_predict_regret_edge_cases(self):
        """Test regret prediction edge cases"""
        test_cases = [
            {
                "name": "Empty Decision",
                "decision": "",
                "expected_status": 422  # Validation error
            },
            {
                "name": "Very Long Decision",
                "decision": "x" * 501,  # Over 500 char limit
                "expected_status": 422  # Validation error
            },
            {
                "name": "Single Character",
                "decision": "a",
                "expected_status": 200
            }
        ]
        
        all_passed = True
        for case in test_cases:
            success, _ = self.run_test(
                f"Edge Case - {case['name']}",
                "POST",
                "predict-regret",
                case['expected_status'],
                data={"decision": case['decision']},
                timeout=30
            )
            if not success:
                all_passed = False
        
        return all_passed

    def test_recent_regrets(self):
        """Test recent regrets endpoint"""
        success, response = self.run_test(
            "Recent Regrets",
            "GET",
            "recent-regrets",
            200
        )
        
        if success and response:
            if isinstance(response, list):
                print(f"   ✅ Got {len(response)} recent regrets")
                # Store a regret ID for later use
                if len(response) > 0 and 'id' in response[0]:
                    self.test_regret_id = response[0]['id']
                    print(f"   ✅ Saved regret ID for testing: {self.test_regret_id}")
                return True
            else:
                print(f"   ❌ Expected list, got {type(response)}")
                return False
        return success

    def test_get_regret_by_id(self):
        """Test getting specific regret by ID endpoint"""
        # First ensure we have a regret ID to test with
        if not hasattr(self, 'test_regret_id'):
            # Try to get a recent regret first
            recent_success, recent_response = self.run_test(
                "Get Recent for ID Test",
                "GET",
                "recent-regrets",
                200
            )
            if recent_success and recent_response and len(recent_response) > 0:
                self.test_regret_id = recent_response[0]['id']
            else:
                # Create a new regret for testing
                create_success, create_response = self.run_test(
                    "Create Regret for ID Test",
                    "POST",
                    "predict-regret",
                    200,
                    data={"decision": "Testing regret ID endpoint"},
                    timeout=60
                )
                if create_success and create_response:
                    self.test_regret_id = create_response['id']
                else:
                    print("   ❌ Cannot create regret for ID testing")
                    return False

        # Test getting the regret by ID
        success, response = self.run_test(
            "Get Regret By ID",
            "GET",
            f"regret/{self.test_regret_id}",
            200
        )
        
        if success and response:
            # Validate response structure
            required_fields = ['id', 'decision', 'regret_score', 'severity', 'future_message', 'timestamp']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"   ❌ Missing fields: {missing_fields}")
                return False
            
            if response['id'] == self.test_regret_id:
                print(f"   ✅ Correct regret returned: {response['decision'][:50]}...")
                return True
            else:
                print(f"   ❌ Wrong regret ID returned")
                return False
        return success

    def test_get_regret_invalid_id(self):
        """Test getting regret with invalid ID"""
        invalid_id = "non-existent-regret-id-12345"
        success, response = self.run_test(
            "Get Regret Invalid ID",
            "GET",
            f"regret/{invalid_id}",
            404
        )
        return success

def main():
    print("🚀 Starting Future Regrets API Tests")
    print("=" * 50)
    
    tester = FutureRegretsAPITester()
    
    # Run all tests
    tests = [
        tester.test_api_root,
        tester.test_example_decision,
        tester.test_predict_regret_simple,
        tester.test_predict_regret_edge_cases,
        tester.test_recent_regrets,
        tester.test_get_regret_by_id,
        tester.test_get_regret_invalid_id
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test crashed: {str(e)}")
            tester.failed_tests.append({
                'name': test.__name__,
                'error': f'Test crashed: {str(e)}'
            })
    
    # Print summary
    print("\n" + "=" * 50)
    print("📊 TEST SUMMARY")
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {len(tester.failed_tests)}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.failed_tests:
        print("\n❌ FAILED TESTS:")
        for i, failure in enumerate(tester.failed_tests, 1):
            print(f"{i}. {failure['name']}")
            if 'error' in failure:
                print(f"   Error: {failure['error']}")
            else:
                print(f"   Expected: {failure['expected']}, Got: {failure['actual']}")
    
    # Return 0 if all tests passed, 1 if any failed
    return 0 if len(tester.failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())