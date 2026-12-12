package com.civicpulse.service;

import com.civicpulse.entity.CodeSequence;
import com.civicpulse.repository.CodeSequenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComplaintCodeService {

    private final CodeSequenceRepository repo;

    public ComplaintCodeService(CodeSequenceRepository repo) {
        this.repo = repo;
    }

    @Transactional
    public String nextCode() {
        CodeSequence seq = repo.findById("COMPLAINT")
                .orElseGet(() -> new CodeSequence("COMPLAINT", 1040L));
        long val = seq.getNextVal();
        seq.setNextVal(val + 1);
        repo.save(seq);
        return "CP-" + val;
    }
}
