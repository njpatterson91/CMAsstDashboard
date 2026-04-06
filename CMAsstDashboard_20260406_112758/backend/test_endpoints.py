#!/usr/bin/env python3
"""
FastAPI Endpoint Tester
Tests all API endpoints to ensure they're working correctly
"""

import requests
import json
from datetime import datetime
from typing import Dict, List
import sys

# API Base URL
BASE_URL = "http://localhost:8000/api"

# Track results
passed_tests = []
failed_tests = []


def log_test(endpoint: str, method: str, status: str, detail: str = ""):
    """Log test result"""
    emoji = "✅" if status == "PASS" else "❌"
    message = f"{emoji} {method:6} {endpoint:40} - {status}"
    if detail:
        message += f" ({detail})"
    print(message)
    
    if status == "PASS":
        passed_tests.append(f"{method} {endpoint}")
    else:
        failed_tests.append(f"{method} {endpoint}: {detail}")


def test_endpoint(method: str, endpoint: str, data: Dict = None, expected_status: int = 200):
    """Test a single endpoint"""
    url = f"{BASE_URL}{endpoint}"
    try:
        if method == "GET":
            response = requests.get(url, timeout=5)
        elif method == "POST":
            response = requests.post(url, json=data, timeout=5)
        elif method == "PUT":
            response = requests.put(url, json=data, timeout=5)
        elif method == "DELETE":
            response = requests.delete(url, timeout=5)
        else:
            log_test(endpoint, method, "FAIL", "Unsupported method")
            return False
        
        if response.status_code == expected_status:
            log_test(endpoint, method, "PASS", f"{response.status_code}")
            return True
        else:
            log_test(endpoint, method, "FAIL", f"Expected {expected_status}, got {response.status_code}")
            return False
    
    except Exception as e:
        log_test(endpoint, method, "FAIL", str(e))
        return False


def main():
    """Run all endpoint tests"""
    print("=" * 80)
    print("🧪 FastAPI Endpoint Testing")
    print("=" * 80)
    print("")
    
    # Check if server is running
    try:
        response = requests.get("http://localhost:8000/health", timeout=2)
        if response.status_code != 200:
            print("❌ Server health check failed!")
            sys.exit(1)
        print("✅ Server is running\n")
    except:
        print("❌ Server is not running! Start it with:")
        print("   cd backend && source venv/bin/activate && uvicorn app.main:app --reload")
        sys.exit(1)
    
    print("Testing Endpoints...")
    print("-" * 80)
    
    # ===== STAFF ENDPOINTS =====
    print("\n📋 STAFF Endpoints:")
    test_endpoint("GET", "/staff/")
    test_endpoint("GET", "/staff/contractors")
    test_endpoint("GET", "/staff/jsw")
    
    # ===== YOUTH ENDPOINTS =====
    print("\n👥 YOUTH Endpoints:")
    test_endpoint("GET", "/youth/")
    # Try to get a specific youth (assuming ID 1 exists)
    test_endpoint("GET", "/youth/1")
    
    # ===== WRITEUPS ENDPOINTS =====
    print("\n📝 WRITEUPS Endpoints:")
    test_endpoint("GET", "/writeups/")
    test_endpoint("GET", "/writeups/offense-categories/")
    test_endpoint("GET", "/writeups/resident-responses/")
    test_endpoint("GET", "/writeups/board-outcomes/")
    
    # ===== VISITATIONS ENDPOINTS =====
    print("\n🚶 VISITATIONS Endpoints:")
    test_endpoint("GET", "/visitations/")
    
    # ===== APPROVED VISITORS ENDPOINTS =====
    print("\n👨‍👩‍👧 APPROVED VISITORS Endpoints:")
    test_endpoint("GET", "/approved-visitors/")
    
    # ===== ROOM ASSIGNMENTS ENDPOINTS =====
    print("\n🏠 ROOM ASSIGNMENTS Endpoints:")
    test_endpoint("GET", "/room-assignments/")
    test_endpoint("GET", "/room-assignments/dorm/occupancy")
    
    # ===== SIRS ENDPOINTS =====
    print("\n🚨 SIRS Endpoints:")
    test_endpoint("GET", "/sirs/")
    
    # ===== ADMIN ENDPOINTS =====
    print("\n⚙️  ADMIN Endpoints:")
    test_endpoint("GET", "/admin/health")
    
    # Print Summary
    print("\n" + "=" * 80)
    print("📊 Test Summary")
    print("=" * 80)
    print(f"✅ Passed: {len(passed_tests)}")
    print(f"❌ Failed: {len(failed_tests)}")
    
    if failed_tests:
        print("\n❌ Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    
    print("")
    
    # Exit code
    sys.exit(0 if len(failed_tests) == 0 else 1)


if __name__ == "__main__":
    main()
