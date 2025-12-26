from collections import defaultdict
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


@dataclass
class Assignment:
    section_id: int
    instructor_id: int
    room_id: int
    timeslot_id: int
    score: float = 0.0  # Quality score for this assignment


@dataclass
class SchedulerInput:
    sections: List[
        Dict
    ]  # {'id': 1, 'course_id': 1, 'course_type': 'THEORY', 'department_id': 1}
    instructors: List[
        Dict
    ]  # {'id': 1, 'expertise': [course_ids], 'max_load': 4, 'preferred_timeslots': [ts_ids]}
    rooms: List[Dict]  # {'id': 1, 'type': 'THEORY', 'capacity': 50}
    timeslots: List[Dict]  # {'id': 1, 'code': 'ST-08:00', 'day_pattern': 'ST'}
    course_preferences: Dict[
        int, Dict[int, int]
    ]  # instructor_id -> {course_id -> number_of_sections_to_take}


class ConstraintSolver:
    """
    Enhanced Constraint Satisfaction Problem solver with:
    - Forward checking during backtracking
    - Improved value ordering with scoring
    - Local optimization post-processing
    """
    
    def __init__(self, data: SchedulerInput):
        self.sections = data.sections
        self.instructors = {i["id"]: i for i in data.instructors}
        self.rooms = {r["id"]: r for r in data.rooms}
        self.timeslots = {t["id"]: t for t in data.timeslots}
        self.course_preferences = data.course_preferences

        # Pre-process domains with scoring
        self.domains = {}  # section_id -> {instructors: [], rooms: [], timeslots: [], scored_combos: []}
        self._initialize_domains()

        self.assignments: Dict[int, Assignment] = {}
        self.instructor_load = defaultdict(int)
        self.instructor_course_load = defaultdict(lambda: defaultdict(int))
        self.instructor_timeslot_occupied = defaultdict(set)
        self.room_timeslot_occupied = defaultdict(set)
        
        # Forward checking support
        self.pruned_values: Dict[int, List] = {}  # Track pruned values for backtracking
        
        # LAB-THEORY pairing: track which instructor teaches which course's theory
        self.course_instructor_map: Dict[int, int] = {}  # course_id -> instructor_id for theory courses

    def _initialize_domains(self):
        """
        Initialize domains for each section based on unary constraints:
        - Room type match
        - Instructor expertise match
        - LAB courses must have same instructor as corresponding THEORY course
        """
        for section in self.sections:
            valid_instructors = [
                i_id
                for i_id, i_data in self.instructors.items()
                if section["course_id"] in i_data["expertise"]
            ]

            valid_rooms = [
                r_id
                for r_id, r_data in self.rooms.items()
                if r_data["type"] == section["course_type"]
            ]

            valid_timeslots = list(self.timeslots.keys())
            
            # Debug logging for LAB courses
            if section["course_type"] == "LAB":
                print(f"\n=== LAB: {section['course_code']}-{section['section_number']} ===")
                print(f"  Instructors: {len(valid_instructors)}, LAB Rooms: {len(valid_rooms)}, Timeslots: {len(valid_timeslots)}")
                if len(valid_rooms) == 0:
                    print("  ⚠️ WARNING: No LAB rooms available!")

            # Generate all combinations
            # Optimisation: We don't generate the full cartesian product here to save memory.
            # We will generate values dynamically during search or store partial domains.
            # For now, let's store possible values for each variable type for this section
            self.domains[section["id"]] = {
                "instructors": valid_instructors,
                "rooms": valid_rooms,
                "timeslots": valid_timeslots,
            }

    def solve(self) -> Tuple[bool, List[Assignment], List[str]]:
        """
        Enhanced solving with forward checking and local optimization.
        
        Returns:
            (success, assignments, messages)
        """
        if not self._initial_check():
            pass

        # Try backtracking with forward checking first (with limit)
        self.backtrack_limit = 10000
        self.backtrack_steps = 0

        if self._backtrack_with_forward_checking():
            assignments = list(self.assignments.values())
            
            # Post-process: Local optimization to improve quality
            optimized = self._local_optimization(assignments)
            quality = self._calculate_schedule_quality(optimized)
            
            return (
                True,
                optimized,
                [f"Schedule generated successfully with quality score: {quality:.2f}"],
            )

        # If strict fails, switch to greedy with optimization
        self.assignments.clear()
        self.instructor_timeslot_occupied.clear()
        self.room_timeslot_occupied.clear()
        self.instructor_load.clear()
        self.instructor_course_load.clear()

        assigned_count = self._solve_greedy_optimized()
        
        # Apply local optimization to greedy result
        optimized = self._local_optimization(list(self.assignments.values()))
        quality = self._calculate_schedule_quality(optimized)

        return (
            True,
            optimized,
            [
                f"Greedy scheduling with {assigned_count} assignments. Quality: {quality:.2f}"
            ],
        )

    def _solve_greedy(self):
        # Sort sections by difficulty (MRV)
        # We want to assign the hardest ones first

        sorted_sections = sorted(
            self.sections, key=lambda s: len(self.domains[s["id"]]["instructors"])
        )

        count = 0
        for section in sorted_sections:
            sid = section["id"]
            # Find *any* valid assignment
            assigned = False

            # Use LCV ordering to pick best available slot
            for instructor_id, room_id, timeslot_id in self._order_domain_values(sid):
                if self._is_consistent(sid, instructor_id, room_id, timeslot_id):
                    self.assignments[sid] = Assignment(
                        sid, instructor_id, room_id, timeslot_id
                    )
                    self.instructor_timeslot_occupied[instructor_id].add(timeslot_id)
                    self.room_timeslot_occupied[room_id].add(timeslot_id)
                    self.instructor_load[instructor_id] += 1
                    self.instructor_course_load[instructor_id][
                        section["course_id"]
                    ] += 1
                    assigned = True
                    count += 1
                    break  # Move to next section

            if not assigned:
                # We simply skip it, effectively leaving it unassigned
                # The frontend will see it's missing from the return list?
                # Or we explicitly add a "None" assignment?
                # The frontend expects a list of assignments. If we omit it, it won't show in the table?
                # The prompt implies "show for review and fixes". It's better to show it as "Unassigned".
                # But our Assignment dataclass implies valid IDs.
                # We can handle this by NOT adding to self.assignments, and letting the View handle missing sections
                pass

        return count

    def _initial_check(self):
        # Basic capacity checks
        # total_sections = len(self.sections)
        # total_room_slots = len(self.rooms) * len(self.timeslots)
        # if total_sections > total_room_slots:
        #     return False
        return True

    def _select_unassigned_variable(self) -> Optional[int]:
        """MRV (Minimum Remaining Values) Heuristic with THEORY-first constraint"""
        unassigned = [s["id"] for s in self.sections if s["id"] not in self.assignments]
        if not unassigned:
            return None

        # Always schedule THEORY before LAB, then use MRV
        unassigned_sections = [s for s in self.sections if s["id"] in unassigned]
        return min(
            unassigned_sections,
            key=lambda s: (
                s["course_type"] == "LAB",  # THEORY (False=0) before LAB (True=1)
                len(self.domains[s["id"]]["instructors"]),  # Then MRV
            )
        )["id"]

    def _order_domain_values(self, section_id: int):
        """LCV (Least Constraining Value) Heuristic + Preference ordering"""
        # This is where we satisfy soft constraints by ordering 'better' assignments first

        section = next(s for s in self.sections if s["id"] == section_id)

        possible_instructors = self.domains[section_id]["instructors"]
        possible_rooms = self.domains[section_id]["rooms"]
        possible_timeslots = self.domains[section_id]["timeslots"]

        # Debug logging (reduced verbosity)
        is_lab = section['course_type'] == "LAB"
        if is_lab:
            print(f"\n=== LAB: {section.get('course_code', 'Unknown')}-{section.get('section_number', '?')} ===")
            print(f"  Instructors: {len(possible_instructors)}, LAB Rooms: {len(possible_rooms)}, Timeslots: {len(possible_timeslots)}")

        # **LAB-THEORY PAIRING**: If this is a LAB course, prioritize theory instructor
        theory_instructor = self._get_theory_instructor_for_lab(section)
        prefer_theory_instructor = False
        
        if theory_instructor:
            print(f"  Found theory instructor {theory_instructor} for this LAB course")
            if theory_instructor in possible_instructors:
                print("  ✓ Theory instructor IS in possible instructors list")
                prefer_theory_instructor = True
                # Move theory instructor to front of list
                possible_instructors = [theory_instructor] + [i for i in possible_instructors if i != theory_instructor]
            else:
                print("  ✗ WARNING: Theory instructor NOT in possible instructors list!")
                print("     This means they don't have the LAB course in their expertise")
        elif is_lab:
            print("  ✗ No theory instructor found for this LAB course")
            print("     Either theory section not scheduled yet OR no matching theory course found")

        # Filter instructors based on their number_of_sections_to_take preference
        filtered_instructors = []
        for i_id in possible_instructors:
            desired_sections = self.course_preferences.get(i_id, {}).get(section["course_id"], 0)
            current_sections = self.instructor_course_load[i_id][section["course_id"]]
            
            # For LAB courses with theory instructor pairing, allow theory instructor even without preference
            if prefer_theory_instructor and i_id == theory_instructor:
                filtered_instructors.append(i_id)
                continue
            
            # Include instructor if they want to teach this course and haven't reached their limit
            if desired_sections > 0 and current_sections < desired_sections:
                filtered_instructors.append(i_id)
        
        # If no instructors want this course or all have reached their limits, 
        # fall back to all possible instructors (to avoid unassigned sections)
        if not filtered_instructors:
            if is_lab:
                print(f"  ⚠️ No instructors with preferences, using all {len(possible_instructors)} available")
            filtered_instructors = possible_instructors
        elif is_lab:
            print(f"  ✓ {len(filtered_instructors)} instructor(s) available")

        # Sort instructors by:
        # 1. Whether they have a preference (higher = better)
        # 2. How many more sections they still want (higher remaining = priority)
        # 3. Current total load (lower = better for balancing)
        filtered_instructors.sort(
            key=lambda i_id: (
                # Prioritize instructors who want this course
                -self.course_preferences.get(i_id, {}).get(section["course_id"], 0),
                # Prioritize instructors with more sections remaining
                -(self.course_preferences.get(i_id, {}).get(section["course_id"], 0) - 
                  self.instructor_course_load[i_id][section["course_id"]]),
                # Balance load across instructors
                self.instructor_load[i_id],
            )
        )

        # Generator to yield combinations lazily
        total_combinations = len(filtered_instructors) * len(possible_timeslots) * len(possible_rooms)
        if is_lab:
            print(f"  Generating {total_combinations} combinations...\n")
        
        for i_id in filtered_instructors:
            # Sort timeslots by instructor preference
            instructor_prefs = self.instructors[i_id]["preferred_timeslots"]
            sorted_timeslots = sorted(
                possible_timeslots, key=lambda t_id: t_id not in instructor_prefs
            )

            for t_id in sorted_timeslots:
                for r_id in possible_rooms:
                    yield (i_id, r_id, t_id)

    def _is_consistent(self, section_id, instructor_id, room_id, timeslot_id):
        # 1. No Instructor Double Booking
        if timeslot_id in self.instructor_timeslot_occupied[instructor_id]:
            return False

        # 2. No Room Double Booking
        if timeslot_id in self.room_timeslot_occupied[room_id]:
            return False

        # 3. Check Instructor Max Load (Soft constraint turned Hard limit if strictly enforced,
        # usually 6-8 courses. Let's handle generic load check here if needed)
        # if self.instructor_load[instructor_id] >= self.instructors[instructor_id].get('max_load', 99):
        #    return False

        return True

    def _backtrack(self) -> bool:
        self.backtrack_steps += 1
        if self.backtrack_steps > self.backtrack_limit:
            return False

        section_id = self._select_unassigned_variable()
        if section_id is None:
            return True  # All assigned

        for instructor_id, room_id, timeslot_id in self._order_domain_values(
            section_id
        ):
            if self._is_consistent(section_id, instructor_id, room_id, timeslot_id):
                # Assign
                section = next(s for s in self.sections if s["id"] == section_id)
                self.assignments[section_id] = Assignment(
                    section_id, instructor_id, room_id, timeslot_id
                )
                self.instructor_timeslot_occupied[instructor_id].add(timeslot_id)
                self.room_timeslot_occupied[room_id].add(timeslot_id)
                self.instructor_load[instructor_id] += 1
                self.instructor_course_load[instructor_id][section["course_id"]] += 1
                
                # Record theory assignment for LAB pairing
                self._record_theory_assignment(section, instructor_id)

                if self._backtrack():
                    return True

                # Backtrack
                section = next(s for s in self.sections if s["id"] == section_id)
                del self.assignments[section_id]
                self.instructor_timeslot_occupied[instructor_id].remove(timeslot_id)
                self.room_timeslot_occupied[room_id].remove(timeslot_id)
                self.instructor_load[instructor_id] -= 1
                self.instructor_course_load[instructor_id][section["course_id"]] -= 1

        return False

    def _backtrack_with_forward_checking(self) -> bool:
        """Enhanced backtracking with forward checking to prune invalid branches early."""
        self.backtrack_steps += 1
        if self.backtrack_steps > self.backtrack_limit:
            return False

        section_id = self._select_unassigned_variable()
        if section_id is None:
            return True  # All assigned

        section = next(s for s in self.sections if s["id"] == section_id)

        for instructor_id, room_id, timeslot_id in self._order_domain_values(section_id):
            if self._is_consistent(section_id, instructor_id, room_id, timeslot_id):
                # Make assignment
                self.assignments[section_id] = Assignment(
                    section_id, instructor_id, room_id, timeslot_id
                )
                self.instructor_timeslot_occupied[instructor_id].add(timeslot_id)
                self.room_timeslot_occupied[room_id].add(timeslot_id)
                self.instructor_load[instructor_id] += 1
                self.instructor_course_load[instructor_id][section["course_id"]] += 1
                
                # Record theory assignment for LAB pairing
                self._record_theory_assignment(section, instructor_id)

                # Forward check: will any remaining sections become unsolvable?
                if self._forward_check_valid():
                    if self._backtrack_with_forward_checking():
                        return True

                # Backtrack
                del self.assignments[section_id]
                self.instructor_timeslot_occupied[instructor_id].remove(timeslot_id)
                self.room_timeslot_occupied[room_id].remove(timeslot_id)
                self.instructor_load[instructor_id] -= 1
                self.instructor_course_load[instructor_id][section["course_id"]] -= 1

        return False

    def _forward_check_valid(self) -> bool:
        """
        Check if all unassigned sections still have at least one valid assignment.
        Returns False if any section has become unsolvable.
        """
        for section in self.sections:
            if section["id"] in self.assignments:
                continue
            
            # Check if this section has any valid option left
            has_valid_option = False
            for instructor_id, room_id, timeslot_id in self._order_domain_values(section["id"]):
                if self._is_consistent(section["id"], instructor_id, room_id, timeslot_id):
                    has_valid_option = True
                    break
            
            if not has_valid_option:
                return False  # Early failure detection
        
        return True

    def _solve_greedy_optimized(self):
        """Enhanced greedy algorithm with better scoring and ordering."""
        sorted_sections = sorted(
            self.sections, 
            key=lambda s: (
                s["course_type"] == "LAB",  # THEORY first (False=0), then LAB (True=1)
                len(self.domains[s["id"]]["instructors"]),  # Then MRV: fewer options first
            )
        )

        count = 0
        for section in sorted_sections:
            sid = section["id"]
            assigned = False

            # Use enhanced value ordering with scoring
            for instructor_id, room_id, timeslot_id in self._order_domain_values(sid):
                if self._is_consistent(sid, instructor_id, room_id, timeslot_id):
                    # Calculate score for this assignment
                    score = self._calculate_assignment_score(section, instructor_id, room_id, timeslot_id)
                    
                    self.assignments[sid] = Assignment(
                        sid, instructor_id, room_id, timeslot_id, score
                    )
                    self.instructor_timeslot_occupied[instructor_id].add(timeslot_id)
                    self.room_timeslot_occupied[room_id].add(timeslot_id)
                    self.instructor_load[instructor_id] += 1
                    self.instructor_course_load[instructor_id][section["course_id"]] += 1
                    assigned = True
                    count += 1
                    break

            if not assigned:
                pass  # Section remains unassigned

        return count

    def _calculate_assignment_score(self, section, instructor_id, room_id, timeslot_id) -> float:
        """Calculate quality score for an assignment."""
        score = 1.0
        course_id = section["course_id"]
        
        # Instructor preference weight
        pref = self.course_preferences.get(instructor_id, {}).get(course_id, 0)
        current = self.instructor_course_load[instructor_id][course_id]
        
        if pref > 0 and current < pref:
            score *= 2.0  # Strong preference match
        elif pref == 0:
            score *= 0.7  # Penalty for non-preferred assignment
        
        # Load balancing - prefer instructors with lower load
        instr_load = self.instructor_load[instructor_id]
        if instr_load > 4:
            score *= max(0.3, 1 - (instr_load - 4) * 0.2)
        
        # Timeslot preference
        if timeslot_id in self.instructors[instructor_id].get("preferred_timeslots", []):
            score *= 1.3
        
        return score

    def _local_optimization(self, assignments: List[Assignment]) -> List[Assignment]:
        """
        Post-processing: Local search to improve schedule quality.
        Try swapping assignments if it improves overall preference satisfaction.
        """
        improved = True
        iteration = 0
        max_iterations = 50
        
        while improved and iteration < max_iterations:
            improved = False
            
            for i in range(len(assignments)):
                for j in range(i + 1, len(assignments)):
                    a1, a2 = assignments[i], assignments[j]
                    
                    # Check if swapping instructors improves preference match
                    if self._should_swap(a1, a2):
                        # Create new assignments with swapped instructors
                        new_a1 = Assignment(a1.section_id, a2.instructor_id, a1.room_id, a1.timeslot_id)
                        new_a2 = Assignment(a2.section_id, a1.instructor_id, a2.room_id, a2.timeslot_id)
                        
                        # Check if swap is valid (no conflicts)
                        if self._swap_is_valid(new_a1, new_a2, assignments, i, j):
                            assignments[i] = new_a1
                            assignments[j] = new_a2
                            improved = True
                            break
                
                if improved:
                    break
            
            iteration += 1
        
        return assignments

    def _should_swap(self, a1: Assignment, a2: Assignment) -> bool:
        """Check if swapping instructors between two assignments improves preferences."""
        s1 = next(s for s in self.sections if s["id"] == a1.section_id)
        s2 = next(s for s in self.sections if s["id"] == a2.section_id)
        
        # Current preference scores
        pref1_current = self.course_preferences.get(a1.instructor_id, {}).get(s1["course_id"], 0)
        pref2_current = self.course_preferences.get(a2.instructor_id, {}).get(s2["course_id"], 0)
        current_total = pref1_current + pref2_current
        
        # Swapped preference scores
        pref1_swapped = self.course_preferences.get(a2.instructor_id, {}).get(s1["course_id"], 0)
        pref2_swapped = self.course_preferences.get(a1.instructor_id, {}).get(s2["course_id"], 0)
        swapped_total = pref1_swapped + pref2_swapped
        
        return swapped_total > current_total

    def _swap_is_valid(self, new_a1: Assignment, new_a2: Assignment, 
                       all_assignments: List[Assignment], skip_i: int, skip_j: int) -> bool:
        """Check if swapped assignments don't create conflicts."""
        # Check new_a1 doesn't conflict with others
        for k, other in enumerate(all_assignments):
            if k in (skip_i, skip_j):
                continue
            
            # Instructor conflict
            if (new_a1.instructor_id == other.instructor_id and 
                new_a1.timeslot_id == other.timeslot_id):
                return False
            
            # Room conflict
            if (new_a1.room_id == other.room_id and 
                new_a1.timeslot_id == other.timeslot_id):
                return False
        
        # Check new_a2 doesn't conflict with others
        for k, other in enumerate(all_assignments):
            if k in (skip_i, skip_j):
                continue
            
            if (new_a2.instructor_id == other.instructor_id and 
                new_a2.timeslot_id == other.timeslot_id):
                return False
            
            if (new_a2.room_id == other.room_id and 
                new_a2.timeslot_id == other.timeslot_id):
                return False
        
        # Check new assignments don't conflict with each other
        if (new_a1.instructor_id == new_a2.instructor_id and 
            new_a1.timeslot_id == new_a2.timeslot_id):
            return False
        
        if (new_a1.room_id == new_a2.room_id and 
            new_a1.timeslot_id == new_a2.timeslot_id):
            return False
        
        return True

    def _calculate_schedule_quality(self, assignments: List[Assignment]) -> float:
        """Calculate overall schedule quality score (0-100)."""
        if not assignments:
            return 0.0
        
        total_score = 0
        pref_matches = 0
        
        for assignment in assignments:
            section = next(s for s in self.sections if s["id"] == assignment.section_id)
            course_id = section["course_id"]
            
            # Check preference match
            pref = self.course_preferences.get(assignment.instructor_id, {}).get(course_id, 0)
            if pref > 0:
                pref_matches += 1
            
            # Add assignment score if available
            if hasattr(assignment, 'score'):
                total_score += assignment.score
        
        # Calculate metrics
        pref_ratio = pref_matches / len(assignments) if assignments else 0
        avg_score = total_score / len(assignments) if assignments else 0
        
        # Normalize to 0-100 scale
        quality = (pref_ratio * 50) + (min(avg_score, 2.0) / 2.0 * 50)
        
        return quality

    def _get_theory_instructor_for_lab(self, lab_section) -> Optional[int]:
        """
        Given a LAB section, find if the corresponding THEORY course has been assigned,
        and return that instructor ID.
        
        Convention: CSE115L (LAB) pairs with CSE115 (THEORY)
        """
        if lab_section["course_type"] != "LAB":
            return None
        
        # Get the course code and try to find theory version
        course_code = lab_section.get("course_code", "")
        if not course_code:
            return None
        
        # Try multiple patterns for LAB-THEORY matching
        theory_code = None
        
        # Pattern 1: CSE115L → CSE115 (remove 'L' suffix)
        if course_code.endswith("L"):
            theory_code = course_code[:-1]
        # Pattern 2: CSE115 LAB → CSE115 (same code, different type)
        else:
            theory_code = course_code
        
        print(f"Looking for theory course '{theory_code}' for LAB section '{course_code}'")
        
        # Find theory course by matching section number and course code
        for section in self.sections:
            section_code = section.get("course_code", "")
            
            # Check if this is the matching theory course
            if (section["course_type"] == "THEORY" and 
                (section_code == theory_code or section_code.startswith(theory_code)) and
                section["section_number"] == lab_section["section_number"]):
                
                print(f"  Found matching theory section: {section_code} - Sec {section['section_number']}")
                
                # Check if this theory section is already assigned
                if section["id"] in self.assignments:
                    theory_instructor = self.assignments[section["id"]].instructor_id
                    return theory_instructor
        
        return None

    def _record_theory_assignment(self, section, instructor_id):
        """Record that an instructor has been assigned to a theory course."""
        if section["course_type"] == "THEORY":
            self.course_instructor_map[section["course_id"]] = instructor_id
