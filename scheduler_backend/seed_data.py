import os
import sys
from datetime import datetime, time, timedelta

import django

# Setup Django environment
sys.path.append(os.getcwd())
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "srs_backend.settings")
django.setup()

from django.contrib.auth.models import User
from scheduler.models import Instructor, Timeslot, Department, Room, Course, Section, ScheduleEntry


def seed_data():
    print("🗑️ Resetting existing data...")
    ScheduleEntry.objects.all().delete()
    Section.objects.all().delete()
    Course.objects.all().delete()
    Room.objects.all().delete()
    Instructor.objects.all().delete()
    Timeslot.objects.all().delete()
    Department.objects.all().delete()
    User.objects.exclude(is_superuser=True).delete()

    print("🚀 Seeding official data...")

    # 1. Official Departments
    deps_data = [
        ("Architecture", "10"), ("LAW", "11"), ("English", "15"), ("Economics", "20"),
        ("Civil Engineering", "25"), ("Environmental Science", "27"), ("Business Administration", "30"),
        ("Computer Science & Engineering", "42"), ("Electrical & Electronic Engineering", "43"),
        ("Electronics & Telecomm Engineering", "45"), ("Biochemistry & Biotechnology", "47"),
        ("Microbiology", "48"), ("Pharmacy", "49"),
    ]
    departments = {}
    for name, code in deps_data:
        dep, _ = Department.objects.get_or_create(name=name, code=code)
        departments[code] = dep

    # 2. Bulk Rooms
    rooms_list = [
        "B113", "B115", "B117", "B118", "B310A", "LAB1", "LAB2", "LAB4",
        "LIB001", "LIB1002", "LIB601", "LIB602", "LIB603", "LIB604", "LIB605", "LIB606", "LIB607", "LIB608", "LIB609", "LIB610", "LIB611",
        "LIB901", "LIB902", "LIB903", "LIB904", "LIB905", "LIB906", "LIB907", "LIB908", "LIB910", "LIB913",
        "NAC1077", "NAC1078", "NAC1079", "NAC1080", "NAC201", "NAC202", "NAC203", "NAC204", "NAC205", "NAC206", "NAC207", "NAC208", "NAC209", "NAC210", "NAC211", "NAC213", "NAC214", "NAC215", "NAC216",
        "NAC301", "NAC302", "NAC303", "NAC304", "NAC305", "NAC306", "NAC307", "NAC308", "NAC309", "NAC310", "NAC311", "NAC313", "NAC314", "NAC315",
        "NAC401", "NAC402", "NAC403", "NAC404", "NAC405", "NAC406", "NAC407", "NAC408", "NAC409", "NAC410", "NAC411", "NAC412", "NAC413", "NAC414", "NAC415",
        "NAC501", "NAC502", "NAC503", "NAC504", "NAC505", "NAC506", "NAC507", "NAC508", "NAC509", "NAC510", "NAC511", "NAC512", "NAC513", "NAC514", "NAC515", "NAC517",
        "NAC601", "NAC602", "NAC603", "NAC604", "NAC605", "NAC617", "NAC618", "NAC619", "NAC619A", "NAC620", "NAC621",
        "NAC990", "NAC991", "NAC992", "NAC993",
        "OAT1001", "OAT1002", "OAT1003", "OAT601", "OAT602", "OAT803", "OAT901", "OAT902", "OAT903",
        "SAC201", "SAC202", "SAC203", "SAC204", "SAC205", "SAC206", "SAC207", "SAC208", "SAC209", "SAC210", "SAC211",
        "SAC304", "SAC305", "SAC306", "SAC307", "SAC308", "SAC309", "SAC310", "SAC311", "SAC312", "SAC313", "SAC314", "SAC315", "SAC316",
        "SAC401", "SAC402", "SAC403", "SAC404", "SAC405", "SAC406", "SAC407", "SAC409", "SAC411", "SAC412", "SAC413", "SAC414", "SAC415", "SAC415B",
        "SAC501", "SAC502", "SAC503", "SAC504", "SAC506", "SAC507", "SAC508", "SAC509", "SAC510", "SAC511", "SAC512", "SAC513", "SAC514",
        "SAC724", "SAC726", "SAC801", "SAC801A", "SAC802", "TV LAB", "TV STUDIO", "Upper Plaza"
    ]
    for r_code in rooms_list:
        if r_code == "Room": continue # Skip header if present
        # Parse building from code prefix (NAC, SAC, LIB, etc)
        building = "OTHER"
        number = r_code
        for b_name in ["NAC", "SAC", "LIB", "OAT", "LAB", "B"]:
            if r_code.startswith(b_name):
                building = b_name
                number = r_code[len(b_name):]
                break
        
        Room.objects.get_or_create(
            building=building,
            room_number=number,
            capacity=40,
            room_type="LAB" if "LAB" in r_code.upper() else "THEORY"
        )

    # 3. Bulk Courses
    courses_list = [
        "ACT201", "ACT202", "ACT310", "ACT320", "ACT360", "ACT370", "ACT380", "ACT410", "ACT430",
        "AMCS502", "AMCS503", "AMCS504", "AMCS505", "ANT101",
        "ARC111", "ARC112", "ARC121", "ARC122", "ARC123", "ARC131", "ARC133", "ARC200", "ARC213", "ARC214", "ARC215", "ARC241", "ARC242", "ARC251", "ARC261", "ARC262", "ARC263", "ARC264", "ARC271", "ARC272", "ARC273", "ARC281", "ARC282", "ARC283", "ARC293", "ARC310", "ARC316", "ARC317", "ARC318", "ARC324", "ARC334", "ARC343", "ARC344", "ARC384", "ARC410", "ARC419", "ARC437", "ARC438", "ARC445", "ARC453", "ARC455", "ARC474", "ARC492", "ARC500", "ARC510", "ARC535", "ARC576", "ARC596", "ARC598",
        "BBT203", "BBT221", "BBT230", "BBT312", "BBT312L", "BBT314", "BBT314L", "BBT315", "BBT316", "BBT316L", "BBT317", "BBT318", "BBT335", "BBT413", "BBT413L", "BBT415", "BBT415L", "BBT416", "BBT417", "BBT419", "BBT421", "BBT422", "BBT423", "BBT424", "BBT425", "BBT427", "BBT601", "BBT608", "BBT609", "BBT615", "BBT616", "BBT622", "BBT623", "BBT631", "BBT638", "BBT639", "BBT654", "BBT671", "BBT685", "BBT701", "BBT702",
        "BEN205", "BIO103", "BIO103L", "BIO201", "BIO201L", "BIO202", "BIO202L", "BSC201", "BUS112", "BUS135", "BUS172", "BUS173", "BUS251", "BUS498", "BUS500", "BUS501", "BUS505", "BUS511", "BUS516", "BUS518", "BUS520", "BUS525", "BUS530", "BUS535", "BUS601", "BUS620", "BUS635", "BUS650", "BUS685", "BUS690", "BUS698", "BUS699", "BUS700",
        "CE6000B", "CE6207", "CE6310", "CE6601", "CE6609", "CEE100", "CEE110", "CEE209", "CEE209L", "CEE210", "CEE211", "CEE211L", "CEE212", "CEE212L", "CEE213", "CEE213L", "CEE214", "CEE214L", "CEE215", "CEE240", "CEE240L", "CEE250", "CEE250L", "CEE260", "CEE271L", "CEE310", "CEE330", "CEE330L", "CEE331", "CEE335", "CEE335L", "CEE340", "CEE350", "CEE360", "CEE360L", "CEE370", "CEE370L", "CEE371L", "CEE373", "CEE373L", "CEE415", "CEE430", "CEE431", "CEE435", "CEE460", "CEE470", "CEE475", "CEE492", "CEE499A", "CEE499B",
        "CHE101", "CHE101L", "CHE201", "CHE202", "CHE202L", "CHE203", "CHE203L", "CHN101", "CHN201",
        "CSE115", "CSE115L", "CSE173", "CSE215", "CSE215L", "CSE225", "CSE225L", "CSE231", "CSE231L", "CSE273", "CSE299", "CSE311", "CSE311L", "CSE323", "CSE325", "CSE327", "CSE331", "CSE331L", "CSE332", "CSE332L", "CSE338", "CSE338L", "CSE373", "CSE411", "CSE413", "CSE413L", "CSE425", "CSE435", "CSE435L", "CSE438", "CSE438L", "CSE440", "CSE445", "CSE465", "CSE482", "CSE482L", "CSE491", "CSE495A", "CSE495B", "CSE498R", "CSE499A", "CSE499B", "CSE542", "CSE552", "CSE562", "CSE564", "CSE596",
        "DEV503", "DEV504", "DEV564", "DEV565", "DEV569", "DEV570", "DEV595", "DEV596",
        "ECO101", "ECO103", "ECO104", "ECO135", "ECO172", "ECO173", "ECO201", "ECO204", "ECO245", "ECO301", "ECO304", "ECO317", "ECO328", "ECO348", "ECO354", "ECO372", "ECO380", "ECO406", "ECO414", "ECO415", "ECO472", "ECO490", "ECO501", "ECO504", "ECO511", "ECO583", "ECO613", "ECO650", "ECO682", "ECO687", "ECO695", "ECO699",
        "EEE111", "EEE111L", "EEE141", "EEE141L", "EEE154", "EEE211", "EEE211L", "EEE221", "EEE221L", "EEE241", "EEE241L", "EEE299", "EEE311", "EEE311L", "EEE312", "EEE312L", "EEE321", "EEE321L", "EEE331", "EEE331L", "EEE332", "EEE332L", "EEE333", "EEE336", "EEE336L", "EEE342", "EEE342L", "EEE361", "EEE362", "EEE362L", "EEE363", "EEE363L", "EEE411", "EEE411L", "EEE413", "EEE413L", "EEE415", "EEE452", "EEE453", "EEE453L", "EEE461", "EEE462", "EEE464", "EEE465", "EEE494", "EEE498R", "EEE499A", "EEE499B", "EEE551", "EEE568", "EEE596",
        "EMB500", "EMB501", "EMB502", "EMB510", "EMB520", "EMB601", "EMB602", "EMB620", "EMB650", "EMB660", "EMB670", "EMB690",
        "EMPG500", "EMPG510", "EMPG530", "EMPG555", "EMPG570",
        "EMPH601", "EMPH605", "EMPH609", "EMPH611", "EMPH631", "EMPH642", "EMPH644", "EMPH653", "EMPH663", "EMPH671", "EMPH672", "EMPH678", "EMPH681", "EMPH704", "EMPH706", "EMPH711", "EMPH712", "EMPH713", "EMPH742", "EMPH745", "EMPH771", "EMPH781", "EMPH805", "EMPH806", "EMPH842",
        "ENG103", "ENG105", "ENG111", "ENG115", "ENG210", "ENG216", "ENG220", "ENG230", "ENG307", "ENG312", "ENG337", "ENG341", "ENG346", "ENG371", "ENG381", "ENG401", "ENG417", "ENG429", "ENG431", "ENG446", "ENG458", "ENG466", "ENG481", "ENG501", "ENG511", "ENG522", "ENG525", "ENG552", "ENG555", "ENG557", "ENG570", "ENG573", "ENG574", "ENG576", "ENG581", "ENG602", "ENG604", "ENG606", "ENG611", "ENG613", "ENG618", "ENG631", "ENG632", "ENG637",
        "ENV102", "ENV107", "ENV107L", "ENV172", "ENV203", "ENV204", "ENV205", "ENV207", "ENV209", "ENV214", "ENV215", "ENV260", "ENV311", "ENV315", "ENV316", "ENV373", "ENV405", "ENV409", "ENV421", "ENV436", "ENV455", "ENV498", "ENV499", "ENV501", "ENV502", "ENV602", "ENV606", "ENV609", "ENV627", "ENV632", "ENV635", "ENV649", "ENV652", "ENV685",
        "ETE111", "ETE111L", "ETE141", "ETE141L", "ETE211", "ETE211L", "ETE221", "ETE221L", "ETE241", "ETE241L", "ETE299", "ETE311", "ETE311L", "ETE312", "ETE312L", "ETE321", "ETE321L", "ETE331", "ETE331L", "ETE332", "ETE332L", "ETE333", "ETE334", "ETE334L", "ETE335", "ETE335L", "ETE361", "ETE412", "ETE412L", "ETE418", "ETE418L", "ETE419", "ETE419L", "ETE498R", "ETE499A", "ETE499B", "ETE596",
        "ETH201", "FIN254", "FIN410", "FIN433", "FIN435", "FIN440", "FIN444", "FIN455", "FIN464", "FIN470", "FIN480", "FIN635", "FIN637", "FIN639", "FIN642", "FIN643", "FIN644", "FIN645", "FIN647", "FIN650",
        "GEO205", "HAS501", "HAS505", "HAS509", "HAS514", "HAS515", "HIS101", "HIS102", "HIS103", "HIS203", "HIS205",
        "HRM340", "HRM360", "HRM370", "HRM380", "HRM450", "HRM470", "HRM602", "HRM603", "HRM604", "HRM610", "HRM631", "HRM660",
        "INB350", "INB372", "INB400", "INB410", "INB480", "INB490", "LAW101", "LAW200", "LBA104",
        "MAT116", "MAT120", "MAT125", "MAT130", "MAT250", "MAT350", "MAT361", "MAT480", "MAT483",
        "MCJ101", "MCJ102", "MCJ103", "MCJ104", "MCJ104L", "MCJ201", "MCJ203", "MCJ203L", "MCJ205", "MCJ303", "MCJ304", "MCJ305", "MCJ305L",
        "MGT212", "MGT314", "MGT321", "MGT330", "MGT351", "MGT360", "MGT368", "MGT410", "MGT460", "MGT489", "MGT490", "MGT610", "MGT656", "MGT680",
        "MIC201", "MIC202", "MIC203", "MIC206", "MIC207", "MIC307", "MIC309", "MIC311", "MIC314", "MIC315", "MIC315L", "MIC316", "MIC316L", "MIC317", "MIC317L", "MIC318", "MIC401", "MIC412", "MIC413", "MIC413L", "MIC414", "MIC414L", "MIC415", "MIC415L", "MIC498",
        "MIS107", "MIS207", "MIS210", "MIS310", "MIS320", "MIS410", "MIS450", "MIS470", "MIS499", "MIS651", "MIS652", "MIS654",
        "MKT202", "MKT330", "MKT337", "MKT344", "MKT355", "MKT382", "MKT412", "MKT417", "MKT460", "MKT465", "MKT470", "MKT475", "MKT621", "MKT623", "MKT624", "MKT627", "MKT628", "MKT629", "MKT633", "MKT634", "MKT636",
        "PAD201", "PBH101", "PBH101L", "PBH602", "PBH605", "PBH609", "PBH611", "PBH631", "PBH642", "PBH644", "PBH653", "PBH663", "PBH671", "PBH672", "PBH678", "PBH681", "PBH701", "PBH704", "PBH706", "PBH711", "PBH712", "PBH713", "PBH714", "PBH742", "PBH745", "PBH761", "PBH771", "PBH781", "PBH782", "PBH805", "PBH806", "PBH842",
        "PHI101", "PHI104", "PHI401", "PHY107", "PHY107L", "PHY108", "PHY108L", "POL101", "POL104", "POL202",
        "PPG500", "PPG510", "PPG515", "PPG540", "PSY101", "PSY101L",
        "SCM310", "SCM320", "SCM450", "SCM601", "SCM603", "SCM605", "SCM607", "SCM608",
        "SOC101", "SOC201", "TNM201", "WMS201"
    ]
    
    # Simple logic to assign department based on course code prefix
    prefix_to_dept = {
        "ARC": "10", "LAW": "11", "ENG": "15", "ECO": "20", "CEE": "25", "ENV": "27", "BUS": "30",
        "CSE": "42", "EEE": "43", "ETE": "45", "BBT": "47", "MIC": "48", "PHM": "49",
        "ACT": "30", "FIN": "30", "HRM": "30", "MGT": "30", "MKT": "30", "MIS": "30" # Business related
    }

    for c_code in courses_list:
        if c_code in ["Course", "Course Name"]: continue
        
        # Determine department
        dept_id = "42" # Default to CSE if unknown
        for prefix, d_code in prefix_to_dept.items():
            if c_code.startswith(prefix):
                dept_id = d_code
                break
        
        Course.objects.get_or_create(
            course_code=c_code,
            course_title=f"Sample {c_code}",
            course_type="LAB" if c_code.endswith("L") else "THEORY",
            department=departments.get(dept_id)
        )

    # 4. Timeslots (Standard)
    day_patterns = ["ST", "MW", "RA"]
    for pattern in day_patterns:
        # Theory
        starts = [time(8, 0), time(9, 40), time(11, 20), time(13, 0), time(14, 40), time(16, 20)]
        for i, st in enumerate(starts):
            current_time = datetime.combine(datetime.today(), st)
            end_time = current_time + timedelta(hours=1, minutes=30)
            Timeslot.objects.get_or_create(
                code=f"{pattern}{i+1}", day_pattern=pattern,
                start_time=current_time.time(), end_time=end_time.time()
            )
        # Lab
        lab_starts = [time(8, 0), time(11, 10), time(14, 20)]
        for i, st in enumerate(lab_starts):
            current_time = datetime.combine(datetime.today(), st)
            end_time = current_time + timedelta(hours=3, minutes=0)
            Timeslot.objects.get_or_create(
                code=f"{pattern}L{i+1}", day_pattern=pattern,
                start_time=current_time.time(), end_time=end_time.time()
            )

    # 5. Admin and Demo Instructor
    u = User.objects.create_user(username="admin_user", password="password123")
    Instructor.objects.create(
        employee_id="DEMO001", name="System Administrator",
        department=departments["42"], user=u
    )

    print(f"✅ Seeding complete! Added {Room.objects.count()} rooms and {Course.objects.count()} courses.")


if __name__ == "__main__":
    seed_data()
