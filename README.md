# NEXUS // Futuristic Dark-AI & E-Commerce Authentication Portal

Connected with **Spring Boot** Java Backend (`ecommerceProject`).

---

## 🔗 Architecture & Connection Overview

- **Frontend**: Running on `http://localhost:5500`
- **Backend**: Spring Boot 3 running on port `9090` (`http://localhost:9090`)
- **Database**: MySQL (`e_commerce_project` on `localhost:3306`)

### Connected Endpoints:
1. **User Registration (Sign Up)**:
   - `POST http://localhost:9090/api/users`
   - Payload:
     ```json
     {
       "username": "nagesh",
       "email": "nagesh@example.com",
       "password": "yourpassword",
       "role": "CUSTOMER"
     }
     ```
   - Features: Encrypted using BCrypt, validation for unique username & email, automatic default role assignment (`CUSTOMER` or `ADMIN`).

2. **User Authentication (Login)**:
   - `POST http://localhost:9090/api/auth/login`
   - Payload:
     ```json
     {
       "username": "nagesh or nagesh@example.com",
       "password": "yourpassword"
     }
     ```
   - Features: Supports login using **either username or email**, issues a signed JWT Token stored in an HTTP-only secure cookie, and returns user metadata (`role`, `username`).

3. **CORS Configuration**:
   - `AuthController` & `UserController` are configured with `@CrossOrigin` allowing `http://localhost:5500`, `http://127.0.0.1:5500`, `http://localhost:5174`, `http://localhost:5173`, and `http://localhost:3000` with `allowCredentials = true`.

---

## 🚀 How to Run the Complete Stack

### Step 1: Start the Spring Boot Backend
Open Eclipse / Spring Tool Suite and run `EcommerceProjectApplication.java`, or run from terminal:
```bash
cd "C:\Users\H.NAGESH\Documents\workspace-spring-tools-for-eclipse-5.0.1.RELEASE\ecommerceProject"
.\mvnw.cmd spring-boot:run
```
*(Make sure your local MySQL service is running on port 3306 with the `e_commerce_project` database).*

### Step 2: Open Frontend
The frontend is served locally at:
👉 **`http://localhost:5500`**

The top bar features a live **Backend Status Indicator** that automatically detects when port 9090 is online!
