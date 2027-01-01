-- Run only against disposable CI database after 001-004. Fail on unexpected privilege or zero positive rows.
BEGIN;
CREATE SCHEMA test_harness;
CREATE FUNCTION test_harness.denied(statement text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER AS $$
BEGIN
  BEGIN EXECUTE statement; EXCEPTION WHEN insufficient_privilege THEN RETURN; END;
  RAISE EXCEPTION 'Expected permission denial';
END $$;
CREATE FUNCTION test_harness.check_true(ok boolean, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %',label; END IF; END $$;
GRANT USAGE ON SCHEMA test_harness TO anon,authenticated,service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA test_harness TO anon,authenticated,service_role;

INSERT INTO auth.users (id,email,email_confirmed_at) VALUES
 ('00000000-0000-0000-0000-000000000001','learner@example.test',now()),
 ('00000000-0000-0000-0000-000000000002','other@example.test',now()),
 ('00000000-0000-0000-0000-000000000003','manager@example.test',now()),
 ('00000000-0000-0000-0000-000000000004','editor@example.test',now()),
 ('00000000-0000-0000-0000-000000000005','suspended@example.test',now()),
 ('00000000-0000-0000-0000-000000000006','admin@example.test',now());
UPDATE public.user_roles SET role='school_manager',managed_institution_id='school_a' WHERE user_id='00000000-0000-0000-0000-000000000003';
UPDATE public.user_roles SET role='editor' WHERE user_id='00000000-0000-0000-0000-000000000004';
UPDATE public.user_roles SET status='suspended' WHERE user_id='00000000-0000-0000-0000-000000000005';
UPDATE public.user_roles SET role='super_admin' WHERE user_id='00000000-0000-0000-0000-000000000006';
INSERT INTO public.institutions(id,name,short_name,monogram,type,address,district,city,lat,lng,hotline,description)
VALUES ('school_a','School A','Alpha','A','Trung tâm đào tạo','10 Test Street','District','City',10,106,'0123456789','Education testing institution'),
       ('school_b','School B','Bravo','B','Trung tâm đào tạo','20 Test Street','District','City',10,106,'0123456789','Education testing institution');
INSERT INTO public.courses(id,code,institution_id,category_id,title,program_type,training_system,start_date,schedule_text,time_slot,duration,summary,lat,lng,approval_status)
VALUES ('course_a','A1','school_a','test','Course Alpha','chung-chi','Chứng chỉ nghề','2027-01-01','Weekdays','Sáng','1 month','A course for policy testing',10,106,'approved'),
       ('course_b','B1','school_b','test','Course Bravo','chung-chi','Chứng chỉ nghề','2027-01-01','Weekdays','Sáng','1 month','A course for policy testing',10,106,'approved');
INSERT INTO storage.objects(bucket_id,name,owner) VALUES ('learner-private','00000000-0000-0000-0000-000000000002/private.pdf','00000000-0000-0000-0000-000000000002');

SET LOCAL ROLE anon;
SELECT test_harness.check_true((SELECT count(*) FROM public.courses WHERE id IN ('course_a','course_b'))=2,'anon sees public courses');
SELECT test_harness.denied('SELECT * FROM public.education_requests');
SELECT test_harness.denied('SELECT * FROM public.course_reviews');
SELECT test_harness.denied('TRUNCATE public.courses');
SELECT test_harness.check_true(NOT has_function_privilege(current_user,'public.process_payos_webhook_event(text,text,bigint,bigint,text)','EXECUTE'),'anon cannot invoke webhook');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
INSERT INTO public.registrations(id,idempotency_key,user_id,course_id,institution_id,learner_name,phone,email)
VALUES ('reg_a','idem_a',auth.uid(),'course_a','school_a','Learner One','0123456789','learner@example.test');
SELECT test_harness.check_true((SELECT count(*) FROM public.registrations WHERE id='reg_a')=1,'learner creates own submitted registration');
SELECT test_harness.denied($q$UPDATE public.registrations SET status='enrolled' WHERE id='reg_a'$q$);
SELECT test_harness.denied($q$UPDATE public.registrations SET institution_id='school_b' WHERE id='reg_a'$q$);
SELECT test_harness.denied($q$INSERT INTO public.registrations(id,idempotency_key,user_id,course_id,institution_id,learner_name,phone,email,status)
 VALUES ('reg_bad','idem_bad',auth.uid(),'course_a','school_a','Learner One','0123456789','learner@example.test','completed')$q$);
SELECT test_harness.denied($q$INSERT INTO public.registrations(id,idempotency_key,user_id,course_id,institution_id,learner_name,phone,email)
 VALUES ('reg_cross','idem_cross',auth.uid(),'course_a','school_b','Learner One','0123456789','learner@example.test')$q$);
INSERT INTO public.course_reviews(id,course_id,institution_id,user_id,registration_id,rating,comment)
VALUES ('rev_a','course_a','school_a',auth.uid(),'reg_a',5,'A real test comment');
SELECT test_harness.denied($q$UPDATE public.course_reviews SET verified_enrollment=true WHERE id='rev_a'$q$);
SELECT test_harness.denied($q$UPDATE public.course_reviews SET partner_reply='fake' WHERE id='rev_a'$q$);
SELECT test_harness.denied($q$UPDATE public.profiles SET email='wrong@example.test' WHERE id=auth.uid()$q$);
UPDATE public.profiles SET preferred_locale='en' WHERE id=auth.uid();
SELECT test_harness.check_true((SELECT preferred_locale FROM public.profiles WHERE id=auth.uid())='en','profile preferences work');
SELECT test_harness.check_true((SELECT count(*) FROM storage.objects WHERE bucket_id='learner-private')=0,'private storage tenant isolation');
SELECT test_harness.denied($q$INSERT INTO storage.objects(bucket_id,name,owner) VALUES ('learner-private','00000000-0000-0000-0000-000000000002/forged.pdf',auth.uid())$q$);
INSERT INTO storage.objects(bucket_id,name,owner) VALUES ('learner-private','00000000-0000-0000-0000-000000000001/self.pdf',auth.uid());
SELECT test_harness.check_true((SELECT count(*) FROM storage.objects WHERE bucket_id='learner-private')=1,'own storage read');
SELECT test_harness.check_true(NOT has_function_privilege(current_user,'public.process_payos_webhook_event(text,text,bigint,bigint,text)','EXECUTE'),'authenticated webhook denied');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
SELECT test_harness.check_true((SELECT count(*) FROM public.registrations WHERE id='reg_a')=0,'cross learner registration invisible');
SELECT test_harness.check_true((SELECT count(*) FROM public.course_reviews WHERE id='rev_a')=0,'cross learner private review invisible');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
SELECT test_harness.denied($q$UPDATE public.institutions SET verified=true WHERE id='school_a'$q$);
SELECT test_harness.denied($q$UPDATE public.courses SET title='Unreviewed change' WHERE id='course_a'$q$);
UPDATE public.courses SET title='Revised draft',approval_status='pending' WHERE id='course_a';
SELECT test_harness.check_true((SELECT approval_status FROM public.courses WHERE id='course_a')='pending','manager can submit draft');
WITH affected AS (UPDATE public.courses SET title='Cross tenant attempt',approval_status='pending' WHERE id='course_b' RETURNING id)
SELECT test_harness.check_true((SELECT count(*) FROM affected)=0,'manager cannot edit another tenant');
UPDATE public.registrations SET status='enrolled' WHERE id='reg_a';
SELECT test_harness.check_true((SELECT status FROM public.registrations WHERE id='reg_a')='enrolled','own school staff can enroll');
SELECT test_harness.denied($q$UPDATE public.course_reviews SET rating=1 WHERE id='rev_a'$q$);
UPDATE public.course_reviews SET partner_reply='Thank you' WHERE id='rev_a';
SELECT test_harness.check_true((SELECT partner_reply FROM public.course_reviews WHERE id='rev_a')='Thank you','own school staff can reply');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000004',true);
UPDATE public.courses SET approval_status='approved' WHERE id='course_a';
SELECT test_harness.check_true((SELECT approval_status FROM public.courses WHERE id='course_a')='approved','editor approves course');
UPDATE public.course_reviews SET verified_enrollment=true WHERE id='rev_a';
SELECT test_harness.check_true((SELECT verified_enrollment FROM public.course_reviews WHERE id='rev_a'),'editor verifies real enrollment');
RESET ROLE;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
SELECT test_harness.check_true(NOT public.is_verified_user(),'suspended account cannot act as verified');
SELECT test_harness.denied($q$INSERT INTO public.registrations(id,idempotency_key,user_id,course_id,institution_id,learner_name,phone,email)
 VALUES ('reg_suspended','idem_suspended',auth.uid(),'course_a','school_a','Suspended','0123456789','suspended@example.test')$q$);
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000006',true);
SELECT test_harness.check_true(public.is_super_admin(),'verified admin remains authorized');
RESET ROLE;
SET LOCAL ROLE service_role;
SELECT test_harness.check_true(has_function_privilege(current_user,'public.process_payos_webhook_event(text,text,bigint,bigint,text)','EXECUTE'),'service role webhook permission');
RESET ROLE;
ROLLBACK;
